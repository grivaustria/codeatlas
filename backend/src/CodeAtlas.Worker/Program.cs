using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Features.Execution;
using CodeAtlas.Infrastructure;
using CodeAtlas.Infrastructure.Execution;
using CodeAtlas.Worker;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

// The execution worker (FR-RUN-04, D-47, D-48). It needs the database (ConnectionStrings:App or DATABASE_URL)
// and a docker CLI that can reach a Docker engine. It runs no HTTP endpoints.
var builder = Host.CreateApplicationBuilder(args);

// The queue is polled every second: keep EF's per-query logs out of the worker's output.
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore", LogLevel.Warning);

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IRequestContext, SystemRequestContext>();
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment);
builder.Services.AddScoped<JobDispatcher>();
builder.Services.Configure<WorkerOptions>(builder.Configuration.GetSection(WorkerOptions.Section));
builder.Services.Configure<DockerOptions>(builder.Configuration.GetSection(DockerOptions.Section));
builder.Services.AddSingleton<ISandboxRunner, DockerRunner>();
builder.Services.AddHostedService<ExecutionWorker>();

await builder.Build().RunAsync();
