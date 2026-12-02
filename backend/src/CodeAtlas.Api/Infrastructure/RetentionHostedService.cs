using CodeAtlas.Infrastructure.Retention;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Api.Infrastructure;

/// <summary>
/// Runs <see cref="RetentionService"/> once a day in the API process (the worker does not run it), after a
/// start-up delay (D-55, legal programme Phase 4). A failed run is logged and retried at the next interval.
/// </summary>
public sealed partial class RetentionHostedService(
    IServiceScopeFactory scopes,
    IOptions<RetentionOptions> options,
    TimeProvider clock,
    ILogger<RetentionHostedService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var settings = options.Value;
        if (!settings.Enabled)
        {
            LogDisabled(logger);
            return;
        }

        try
        {
            await Task.Delay(TimeSpan.FromMinutes(Math.Max(0, settings.StartupDelayMinutes)), clock, stoppingToken);
            using var timer = new PeriodicTimer(TimeSpan.FromHours(Math.Max(1, settings.IntervalHours)), clock);
            do
            {
                await RunOnceAsync(stoppingToken);
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Shutting down.
        }
    }

    private async Task RunOnceAsync(CancellationToken stoppingToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<RetentionService>().PurgeAsync(clock.GetUtcNow().UtcDateTime, stoppingToken);
        }
        catch (Exception problem) when (problem is not OperationCanceledException)
        {
            LogFailed(logger, problem);
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Retention is disabled (Retention:Enabled=false): logs and audit network data are not being purged.")]
    private static partial void LogDisabled(ILogger logger);

    [LoggerMessage(Level = LogLevel.Error, Message = "Retention purge failed; it will run again at the next interval.")]
    private static partial void LogFailed(ILogger logger, Exception problem);
}
