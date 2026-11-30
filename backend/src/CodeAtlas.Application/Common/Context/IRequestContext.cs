namespace CodeAtlas.Application.Common.Context;

/// <summary>Who is making the current request and from where; feeds the audit fields.</summary>
public interface IRequestContext
{
    int? UserId { get; }

    string? DeviceName { get; }

    string? IPAddress { get; }
}

/// <summary>Used outside a request (migrations, seeding): no user, device or IP.</summary>
public sealed class SystemRequestContext : IRequestContext
{
    public int? UserId => null;

    public string? DeviceName => null;

    public string? IPAddress => null;
}
