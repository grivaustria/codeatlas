using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Features.ImportExport;
using CodeAtlas.Application.Features.Licenses;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.AssetTypes;
using CodeAtlas.Application.Features.Auth;
using CodeAtlas.Application.Features.Categories;
using CodeAtlas.Application.Features.Dashboard;
using CodeAtlas.Application.Features.Execution;
using CodeAtlas.Application.Features.Search;
using CodeAtlas.Application.Features.Seeding;
using CodeAtlas.Application.Features.Tags;
using CodeAtlas.Application.Features.Technologies;
using CodeAtlas.Application.Features.Preview;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Application.Features.Workspaces;
using CodeAtlas.Domain.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.Application;

public static class DependencyInjection
{
    /// <summary>Registers the use cases. Add one line per feature service.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<JwtOptions>().Bind(configuration.GetSection(JwtOptions.Section))
            .ValidateDataAnnotations().ValidateOnStart();
        services.Configure<OwnerOptions>(configuration.GetSection(OwnerOptions.Section));
        services.AddSingleton<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();
        services.AddSingleton(TimeProvider.System);

        services.AddScoped<AuthService>();
        services.AddScoped<OwnerBootstrapper>();

        services.AddScoped<AssetTypeService>();
        services.AddScoped<TechnologyService>();
        services.AddScoped<LicenseService>();
        services.AddScoped<CategoryService>();
        services.AddScoped<TagService>();
        services.AddScoped<AssetService>();
        services.AddScoped<VersionService>();
        services.AddScoped<SearchService>();
        services.AddScoped<DashboardService>();
        services.AddScoped<WorkspaceService>();
        services.AddScoped<PreviewDependencyService>();
        services.AddScoped<ImportService>();
        services.AddScoped<ExportService>();
        services.Configure<ExecutionOptions>(configuration.GetSection(ExecutionOptions.Section));
        services.AddScoped<ExecutionService>();
        services.AddScoped<JobDispatcher>();
        services.AddScoped<IDataSeeder, AssetTypeSeeder>();
        services.AddScoped<IDataSeeder, TechnologySeeder>();
        services.AddScoped<IDataSeeder, LicenseSeeder>();
        services.AddScoped<IDataSeeder, PreviewDependencySeeder>();
        services.Configure<SeedOptions>(configuration.GetSection(SeedOptions.Section));
        services.AddScoped<ContentSeeder>();
        services.AddScoped<IDataSeeder>(sp => sp.GetRequiredService<ContentSeeder>());

        return services;
    }
}
