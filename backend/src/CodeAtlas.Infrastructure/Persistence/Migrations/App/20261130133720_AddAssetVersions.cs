using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddAssetVersions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CurrentVersionId",
                schema: "app",
                table: "Asset",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "AssetVersion",
                schema: "app",
                columns: table => new
                {
                    AssetVersionId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetId = table.Column<int>(type: "integer", nullable: false),
                    Version = table.Column<string>(type: "character varying(32)", unicode: false, maxLength: 32, nullable: false),
                    Major = table.Column<int>(type: "integer", nullable: false),
                    Minor = table.Column<int>(type: "integer", nullable: false),
                    Patch = table.Column<int>(type: "integer", nullable: false),
                    ChangeDescription = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    CreatedBy = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedBy = table.Column<int>(type: "integer", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeviceName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    IPAddress = table.Column<string>(type: "character varying(45)", unicode: false, maxLength: 45, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssetVersion", x => x.AssetVersionId);
                    table.ForeignKey(
                        name: "FK_AssetVersion_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetVersion_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetVersion_Asset_AssetId",
                        column: x => x.AssetId,
                        principalSchema: "app",
                        principalTable: "Asset",
                        principalColumn: "AssetId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AssetDependency",
                schema: "app",
                columns: table => new
                {
                    AssetDependencyId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetVersionId = table.Column<int>(type: "integer", nullable: false),
                    Kind = table.Column<string>(type: "character varying(16)", unicode: false, maxLength: 16, nullable: false),
                    PackageName = table.Column<string>(type: "character varying(214)", unicode: false, maxLength: 214, nullable: true),
                    VersionRange = table.Column<string>(type: "character varying(64)", unicode: false, maxLength: 64, nullable: true),
                    DependsOnAssetId = table.Column<int>(type: "integer", nullable: true),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    CreatedBy = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedBy = table.Column<int>(type: "integer", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeviceName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    IPAddress = table.Column<string>(type: "character varying(45)", unicode: false, maxLength: 45, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssetDependency", x => x.AssetDependencyId);
                    table.ForeignKey(
                        name: "FK_AssetDependency_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetDependency_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetDependency_AssetVersion_AssetVersionId",
                        column: x => x.AssetVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AssetDependency_Asset_DependsOnAssetId",
                        column: x => x.DependsOnAssetId,
                        principalSchema: "app",
                        principalTable: "Asset",
                        principalColumn: "AssetId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "AssetDocumentation",
                schema: "app",
                columns: table => new
                {
                    AssetDocumentationId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetVersionId = table.Column<int>(type: "integer", nullable: false),
                    Section = table.Column<string>(type: "character varying(32)", unicode: false, maxLength: 32, nullable: false),
                    Markdown = table.Column<string>(type: "text", nullable: false),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    CreatedBy = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedBy = table.Column<int>(type: "integer", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeviceName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    IPAddress = table.Column<string>(type: "character varying(45)", unicode: false, maxLength: 45, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssetDocumentation", x => x.AssetDocumentationId);
                    table.ForeignKey(
                        name: "FK_AssetDocumentation_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetDocumentation_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetDocumentation_AssetVersion_AssetVersionId",
                        column: x => x.AssetVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AssetExample",
                schema: "app",
                columns: table => new
                {
                    AssetExampleId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetVersionId = table.Column<int>(type: "integer", nullable: false),
                    Title = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    SampleCode = table.Column<string>(type: "text", nullable: true),
                    InputJson = table.Column<string>(type: "jsonb", nullable: true),
                    ExpectedOutputJson = table.Column<string>(type: "jsonb", nullable: true),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    CreatedBy = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedBy = table.Column<int>(type: "integer", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeviceName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    IPAddress = table.Column<string>(type: "character varying(45)", unicode: false, maxLength: 45, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssetExample", x => x.AssetExampleId);
                    table.ForeignKey(
                        name: "FK_AssetExample_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetExample_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetExample_AssetVersion_AssetVersionId",
                        column: x => x.AssetVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AssetFile",
                schema: "app",
                columns: table => new
                {
                    AssetFileId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetVersionId = table.Column<int>(type: "integer", nullable: false),
                    Path = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: false),
                    Language = table.Column<string>(type: "character varying(32)", unicode: false, maxLength: 32, nullable: false),
                    Content = table.Column<string>(type: "text", nullable: false),
                    SizeBytes = table.Column<int>(type: "integer", nullable: false),
                    Sha256 = table.Column<string>(type: "character(64)", unicode: false, fixedLength: true, maxLength: 64, nullable: false),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    CreatedBy = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedBy = table.Column<int>(type: "integer", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeviceName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    IPAddress = table.Column<string>(type: "character varying(45)", unicode: false, maxLength: 45, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssetFile", x => x.AssetFileId);
                    table.ForeignKey(
                        name: "FK_AssetFile_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetFile_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetFile_AssetVersion_AssetVersionId",
                        column: x => x.AssetVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Asset_CurrentVersionId",
                schema: "app",
                table: "Asset",
                column: "CurrentVersionId");

            migrationBuilder.CreateIndex(
                name: "IX_AssetDependency_AssetVersionId",
                schema: "app",
                table: "AssetDependency",
                column: "AssetVersionId");

            migrationBuilder.CreateIndex(
                name: "IX_AssetDependency_CreatedBy",
                schema: "app",
                table: "AssetDependency",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetDependency_DependsOnAssetId",
                schema: "app",
                table: "AssetDependency",
                column: "DependsOnAssetId");

            migrationBuilder.CreateIndex(
                name: "IX_AssetDependency_Uid",
                schema: "app",
                table: "AssetDependency",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetDependency_UpdatedBy",
                schema: "app",
                table: "AssetDependency",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetDocumentation_AssetVersionId_Section",
                schema: "app",
                table: "AssetDocumentation",
                columns: new[] { "AssetVersionId", "Section" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetDocumentation_CreatedBy",
                schema: "app",
                table: "AssetDocumentation",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetDocumentation_Uid",
                schema: "app",
                table: "AssetDocumentation",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetDocumentation_UpdatedBy",
                schema: "app",
                table: "AssetDocumentation",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetExample_AssetVersionId",
                schema: "app",
                table: "AssetExample",
                column: "AssetVersionId");

            migrationBuilder.CreateIndex(
                name: "IX_AssetExample_CreatedBy",
                schema: "app",
                table: "AssetExample",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetExample_Uid",
                schema: "app",
                table: "AssetExample",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetExample_UpdatedBy",
                schema: "app",
                table: "AssetExample",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetFile_AssetVersionId_Path",
                schema: "app",
                table: "AssetFile",
                columns: new[] { "AssetVersionId", "Path" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetFile_CreatedBy",
                schema: "app",
                table: "AssetFile",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetFile_Uid",
                schema: "app",
                table: "AssetFile",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetFile_UpdatedBy",
                schema: "app",
                table: "AssetFile",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetVersion_AssetId_Major_Minor_Patch",
                schema: "app",
                table: "AssetVersion",
                columns: new[] { "AssetId", "Major", "Minor", "Patch" });

            migrationBuilder.CreateIndex(
                name: "IX_AssetVersion_AssetId_Version",
                schema: "app",
                table: "AssetVersion",
                columns: new[] { "AssetId", "Version" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetVersion_CreatedBy",
                schema: "app",
                table: "AssetVersion",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetVersion_Uid",
                schema: "app",
                table: "AssetVersion",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetVersion_UpdatedBy",
                schema: "app",
                table: "AssetVersion",
                column: "UpdatedBy");

            migrationBuilder.AddForeignKey(
                name: "FK_Asset_AssetVersion_CurrentVersionId",
                schema: "app",
                table: "Asset",
                column: "CurrentVersionId",
                principalSchema: "app",
                principalTable: "AssetVersion",
                principalColumn: "AssetVersionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Asset_AssetVersion_CurrentVersionId",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropTable(
                name: "AssetDependency",
                schema: "app");

            migrationBuilder.DropTable(
                name: "AssetDocumentation",
                schema: "app");

            migrationBuilder.DropTable(
                name: "AssetExample",
                schema: "app");

            migrationBuilder.DropTable(
                name: "AssetFile",
                schema: "app");

            migrationBuilder.DropTable(
                name: "AssetVersion",
                schema: "app");

            migrationBuilder.DropIndex(
                name: "IX_Asset_CurrentVersionId",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropColumn(
                name: "CurrentVersionId",
                schema: "app",
                table: "Asset");
        }
    }
}
