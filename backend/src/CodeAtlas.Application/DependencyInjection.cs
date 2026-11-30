using CodeAtlas.Application.Features.Auth;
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

        return services;
    }
}
