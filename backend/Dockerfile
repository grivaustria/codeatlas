# CodeAtlas API image. Build from the backend folder: docker build -t codeatlas-api .

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore first so the package layer stays cached until a project file changes.
COPY global.json Directory.Build.props Directory.Packages.props .editorconfig ./
COPY src/CodeAtlas.Domain/CodeAtlas.Domain.csproj src/CodeAtlas.Domain/
COPY src/CodeAtlas.Application/CodeAtlas.Application.csproj src/CodeAtlas.Application/
COPY src/CodeAtlas.Infrastructure/CodeAtlas.Infrastructure.csproj src/CodeAtlas.Infrastructure/
COPY src/CodeAtlas.Api/CodeAtlas.Api.csproj src/CodeAtlas.Api/
RUN dotnet restore src/CodeAtlas.Api/CodeAtlas.Api.csproj

COPY src/ src/
# The release version (deploy.yml passes the tag); /api/health reports it, so a deploy can wait for the new image.
ARG VERSION=0.0.0
RUN dotnet publish src/CodeAtlas.Api/CodeAtlas.Api.csproj -c Release -o /app --no-restore -p:UseAppHost=false -p:Version=${VERSION}

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# Secrets and connection strings come from environment variables, never the image.
ENV PORT=8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_EnableDiagnostics=0

COPY --from=build /app .
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "CodeAtlas.Api.dll"]
