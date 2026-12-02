using System.Buffers.Binary;
using System.IO.Compression;
using System.Text;
using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.ImportExport;

namespace CodeAtlas.UnitTests;

/// <summary>Malicious and unusable ZIP uploads (D-45, NFR-SEC-02). Every archive is built in memory.</summary>
public sealed class ArchiveReaderTests
{
    [Fact]
    public void A_normal_project_yields_its_source_files_and_skips_the_rest_with_warnings()
    {
        var zip = Zip(
            ("src/format-bytes.ts", Encoding.UTF8.GetBytes("export const x = 1;")),
            ("README.md", Encoding.UTF8.GetBytes("# Hello")),
            ("node_modules/left-pad/index.js", Encoding.UTF8.GetBytes("module.exports = 1;")),
            ("logo.png", [0x89, 0x50, 0x4E, 0x47]),
            ("data.txt", [0x41, 0x00, 0x42]),
            ("My File.ts", Encoding.UTF8.GetBytes("export {};")));

        var content = ArchiveReader.Read(zip);

        Assert.Equal(["src/format-bytes.ts", "README.md"], content.Entries.Select(e => e.Path));
        Assert.Equal("export const x = 1;", content.Entries[0].Content);
        Assert.Equal(4, content.Warnings.Count);
        Assert.Contains(content.Warnings, w => w.StartsWith("node_modules/", StringComparison.Ordinal));
        Assert.Contains(content.Warnings, w => w.Contains("binary", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("../evil.ts", "climbs out")]
    [InlineData("src/../../evil.ts", "climbs out")]
    [InlineData("/etc/passwd.txt", "absolute path")]
    [InlineData("C:/Windows/evil.ts", "absolute path")]
    [InlineData("src\\..\\evil.ts", "backslash")]
    [InlineData("inner/payload.zip", "nested archives")]
    public void Unsafe_paths_reject_the_whole_archive(string path, string reason)
    {
        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(Zip(("ok.ts", "a"u8.ToArray()), (path, "b"u8.ToArray()))));
        Assert.Equal(ErrorCodes.ValidationError, problem.Type);
        Assert.Contains(reason, problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_symbolic_link_rejects_the_archive()
    {
        var stream = new MemoryStream();
        using (var archive = new ZipArchive(stream, ZipArchiveMode.Create, leaveOpen: true))
        {
            var link = archive.CreateEntry("link.ts");
            link.ExternalAttributes = unchecked((int)0xA1FF0000); // S_IFLNK | 0777
            using var writer = link.Open();
            writer.Write("/etc/passwd"u8);
        }

        stream.Position = 0;
        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(stream));
        Assert.Contains("symbolic link", problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Too_many_entries_reject_the_archive()
    {
        var entries = Enumerable.Range(0, ArchiveReader.MaxEntries + 1).Select(i => ("f" + i + ".ts", "x"u8.ToArray())).ToArray();
        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(Zip(entries)));
        Assert.Contains("more than " + ArchiveReader.MaxEntries + " entries", problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_zip_bomb_is_stopped_by_the_compression_ratio()
    {
        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(Zip(("bomb.ts", new byte[200 * 1024]))));
        Assert.Contains("compression ratio", problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_large_bomb_is_rejected_by_its_declared_ratio_before_reading()
    {
        var payload = new byte[5 * 1024 * 1024];
        Array.Fill(payload, (byte)'a');
        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(Zip(("bomb.ts", payload))));
        Assert.Contains("compression ratio", problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_header_that_lies_about_the_size_does_not_let_a_bomb_through()
    {
        var payload = new byte[200 * 1024];
        Array.Fill(payload, (byte)'a');
        var zip = Zip(("bomb.ts", payload)).ToArray();
        PatchUncompressedSizes(zip, 10);

        // Either the archive is rejected, or decompression stops at the declared size: never 200 KB.
        try
        {
            var content = ArchiveReader.Read(new MemoryStream(zip));
            Assert.All(content.Entries, e => Assert.True(e.Content.Length <= 10));
        }
        catch (ApiException problem)
        {
            Assert.Equal(ErrorCodes.ValidationError, problem.Type);
        }
    }

    [Fact]
    public void Too_much_data_in_total_rejects_the_archive()
    {
        // Random-looking text compresses poorly, so only the 20 MB total stops it (no ratio trigger).
        var random = new Random(7);
        var entries = Enumerable.Range(0, 90).Select(i =>
        {
            var text = new char[250 * 1024];
            for (var c = 0; c < text.Length; c++)
            {
                text[c] = (char)random.Next('a', 'z' + 1);
            }

            return ("part" + i + ".txt", Encoding.UTF8.GetBytes(text));
        }).ToArray();

        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(Zip(entries)));
        Assert.Contains("MB once decompressed", problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_file_over_the_per_file_limit_is_skipped()
    {
        var random = new Random(3);
        var text = new char[300 * 1024];
        for (var c = 0; c < text.Length; c++)
        {
            text[c] = (char)random.Next('a', 'z' + 1);
        }

        var content = ArchiveReader.Read(Zip(("big.ts", Encoding.UTF8.GetBytes(text)), ("small.ts", "x"u8.ToArray())));
        Assert.Equal(["small.ts"], content.Entries.Select(e => e.Path));
        Assert.Contains(content.Warnings, w => w.StartsWith("big.ts: skipped (larger than", StringComparison.Ordinal));
    }

    [Fact]
    public void Garbage_is_not_a_zip()
    {
        var problem = Assert.Throws<ApiException>(() => ArchiveReader.Read(new MemoryStream("MZ this is not a zip at all"u8.ToArray())));
        Assert.Contains("not a valid ZIP", problem.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("src/a.tsx", true)]
    [InlineData("query.sql", true)]
    [InlineData("notes.txt", true)]
    [InlineData(".env", false)]
    [InlineData("app.exe", false)]
    [InlineData("Makefile", false)]
    [InlineData("pkg/README", false)]
    // Licence and notice files are kept so their notices survive import (legal programme Phase 3b).
    [InlineData("LICENSE", true)]
    [InlineData("pkg/licence", true)]
    [InlineData("NOTICE", true)]
    [InlineData("COPYING", true)]
    [InlineData("LICENSE.md", true)]
    public void Source_paths_are_recognised_by_extension(string path, bool expected) =>
        Assert.Equal(expected, SourceFileRules.IsSourcePath(path));

    [Fact]
    public void Text_must_be_valid_utf8_without_nul_bytes()
    {
        Assert.Equal("héllo", SourceFileRules.DecodeText([0xEF, 0xBB, 0xBF, .. Encoding.UTF8.GetBytes("héllo")]));
        Assert.Null(SourceFileRules.DecodeText([0x68, 0xC3]));
        Assert.Null(SourceFileRules.DecodeText([0x68, 0x00, 0x69]));
    }

    internal static MemoryStream Zip(params (string Path, byte[] Content)[] entries)
    {
        var stream = new MemoryStream();
        using (var archive = new ZipArchive(stream, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var (path, content) in entries)
            {
                using var writer = archive.CreateEntry(path, CompressionLevel.Optimal).Open();
                writer.Write(content);
            }
        }

        stream.Position = 0;
        return stream;
    }

    /// <summary>Rewrites the uncompressed size in every local and central header, as a hand-crafted bomb would.</summary>
    private static void PatchUncompressedSizes(byte[] zip, uint size)
    {
        for (var i = 0; i + 4 <= zip.Length; i++)
        {
            var signature = BinaryPrimitives.ReadUInt32LittleEndian(zip.AsSpan(i));
            if (signature == 0x04034b50)
            {
                BinaryPrimitives.WriteUInt32LittleEndian(zip.AsSpan(i + 22), size);
            }
            else if (signature == 0x02014b50)
            {
                BinaryPrimitives.WriteUInt32LittleEndian(zip.AsSpan(i + 24), size);
            }
        }
    }
}
