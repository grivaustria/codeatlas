using System.Text.Json;
using CodeAtlas.Api.Infrastructure;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.ImportExport;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>
/// Import (FR-IO-01, D-43): preview an upload, then send it again with the owner's choices. Owner only. These two
/// actions raise the 1 MB body limit to the upload size (D-45); the content is read in memory and never executed.
/// </summary>
[Route("api/imports")]
public sealed class ImportsController(ImportService service) : ApiControllerBase
{
    private const long MaxRequestBytes = ArchiveReader.MaxUploadBytes + (256 * 1024);

    private static readonly JsonSerializerOptions ChoicesJson = new(JsonSerializerDefaults.Web) { MaxDepth = 8 };

    [HttpPost("preview")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    [UploadLimit(MaxRequestBytes)]
    public async Task<ActionResult<ApiResponse<ImportPreviewDto>>> Preview([FromForm] List<IFormFile> files, CancellationToken cancellationToken) =>
        Envelope(await service.PreviewAsync(await ReadAsync(files, cancellationToken), cancellationToken));

    /// <summary><paramref name="choices"/> is the JSON of <see cref="ImportConfirmInput"/>, sent as a form field next to the files.</summary>
    [HttpPost]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    [UploadLimit(MaxRequestBytes)]
    public async Task<ActionResult<ApiResponse<ImportResultDto>>> Import([FromForm] List<IFormFile> files, [FromForm] string choices, CancellationToken cancellationToken)
    {
        ImportConfirmInput? input;
        try
        {
            input = JsonSerializer.Deserialize<ImportConfirmInput>(choices, ChoicesJson);
        }
        catch (JsonException)
        {
            throw ApiException.Validation("Choices: not valid JSON.");
        }

        return Created(await service.ImportAsync(
            await ReadAsync(files, cancellationToken),
            input ?? throw ApiException.Validation("Choices: required."),
            cancellationToken));
    }

    private static async Task<List<UploadedFile>> ReadAsync(List<IFormFile> files, CancellationToken cancellationToken)
    {
        var uploads = new List<UploadedFile>();
        foreach (var file in files)
        {
            if (file.Length > ArchiveReader.MaxUploadBytes)
            {
                throw new ApiException(413, ErrorCodes.FileTooLarge, "Uploads must be " + (ArchiveReader.MaxUploadBytes / 1024 / 1024) + " MB or smaller.");
            }

            using var buffer = new MemoryStream((int)file.Length);
            await file.CopyToAsync(buffer, cancellationToken);
            uploads.Add(new UploadedFile(file.FileName, buffer.ToArray()));
        }

        return uploads;
    }
}
