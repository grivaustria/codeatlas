using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddWorkspaces : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EditorWorkspace",
                schema: "app",
                columns: table => new
                {
                    EditorWorkspaceId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Kind = table.Column<string>(type: "character varying(16)", unicode: false, maxLength: 16, nullable: false),
                    AssetId = table.Column<int>(type: "integer", nullable: true),
                    BaseVersionId = table.Column<int>(type: "integer", nullable: true),
                    Template = table.Column<string>(type: "character varying(32)", unicode: false, maxLength: 32, nullable: true),
                    SettingsJson = table.Column<string>(type: "jsonb", nullable: true),
                    Revision = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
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
                    table.PrimaryKey("PK_EditorWorkspace", x => x.EditorWorkspaceId);
                    table.ForeignKey(
                        name: "FK_EditorWorkspace_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_EditorWorkspace_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_EditorWorkspace_AssetVersion_BaseVersionId",
                        column: x => x.BaseVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId");
                    table.ForeignKey(
                        name: "FK_EditorWorkspace_Asset_AssetId",
                        column: x => x.AssetId,
                        principalSchema: "app",
                        principalTable: "Asset",
                        principalColumn: "AssetId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceFile",
                schema: "app",
                columns: table => new
                {
                    WorkspaceFileId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EditorWorkspaceId = table.Column<int>(type: "integer", nullable: false),
                    Path = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: false),
                    Language = table.Column<string>(type: "character varying(32)", unicode: false, maxLength: 32, nullable: false),
                    Content = table.Column<string>(type: "text", nullable: false),
                    SizeBytes = table.Column<int>(type: "integer", nullable: false),
                    Sha256 = table.Column<string>(type: "character(64)", unicode: false, fixedLength: true, maxLength: 64, nullable: false),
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
                    table.PrimaryKey("PK_WorkspaceFile", x => x.WorkspaceFileId);
                    table.ForeignKey(
                        name: "FK_WorkspaceFile_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceFile_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceFile_EditorWorkspace_EditorWorkspaceId",
                        column: x => x.EditorWorkspaceId,
                        principalSchema: "app",
                        principalTable: "EditorWorkspace",
                        principalColumn: "EditorWorkspaceId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceFolder",
                schema: "app",
                columns: table => new
                {
                    WorkspaceFolderId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EditorWorkspaceId = table.Column<int>(type: "integer", nullable: false),
                    Path = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: false),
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
                    table.PrimaryKey("PK_WorkspaceFolder", x => x.WorkspaceFolderId);
                    table.ForeignKey(
                        name: "FK_WorkspaceFolder_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceFolder_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceFolder_EditorWorkspace_EditorWorkspaceId",
                        column: x => x.EditorWorkspaceId,
                        principalSchema: "app",
                        principalTable: "EditorWorkspace",
                        principalColumn: "EditorWorkspaceId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceSession",
                schema: "app",
                columns: table => new
                {
                    WorkspaceSessionId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EditorWorkspaceId = table.Column<int>(type: "integer", nullable: false),
                    AppUserId = table.Column<int>(type: "integer", nullable: false),
                    OpenTabsJson = table.Column<string>(type: "jsonb", nullable: false),
                    LayoutJson = table.Column<string>(type: "jsonb", nullable: true),
                    ActiveFilePath = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: true),
                    LastOpenedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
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
                    table.PrimaryKey("PK_WorkspaceSession", x => x.WorkspaceSessionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceSession_AppUser_AppUserId",
                        column: x => x.AppUserId,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkspaceSession_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceSession_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceSession_EditorWorkspace_EditorWorkspaceId",
                        column: x => x.EditorWorkspaceId,
                        principalSchema: "app",
                        principalTable: "EditorWorkspace",
                        principalColumn: "EditorWorkspaceId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EditorWorkspace_AssetId",
                schema: "app",
                table: "EditorWorkspace",
                column: "AssetId",
                unique: true,
                filter: "\"AssetId\" IS NOT NULL AND \"IsActive\" = TRUE");

            migrationBuilder.CreateIndex(
                name: "IX_EditorWorkspace_BaseVersionId",
                schema: "app",
                table: "EditorWorkspace",
                column: "BaseVersionId");

            migrationBuilder.CreateIndex(
                name: "IX_EditorWorkspace_CreatedBy",
                schema: "app",
                table: "EditorWorkspace",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_EditorWorkspace_Uid",
                schema: "app",
                table: "EditorWorkspace",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EditorWorkspace_UpdatedBy",
                schema: "app",
                table: "EditorWorkspace",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFile_CreatedBy",
                schema: "app",
                table: "WorkspaceFile",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFile_EditorWorkspaceId_Path",
                schema: "app",
                table: "WorkspaceFile",
                columns: new[] { "EditorWorkspaceId", "Path" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFile_Uid",
                schema: "app",
                table: "WorkspaceFile",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFile_UpdatedBy",
                schema: "app",
                table: "WorkspaceFile",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFolder_CreatedBy",
                schema: "app",
                table: "WorkspaceFolder",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFolder_EditorWorkspaceId_Path",
                schema: "app",
                table: "WorkspaceFolder",
                columns: new[] { "EditorWorkspaceId", "Path" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFolder_Uid",
                schema: "app",
                table: "WorkspaceFolder",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceFolder_UpdatedBy",
                schema: "app",
                table: "WorkspaceFolder",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceSession_AppUserId",
                schema: "app",
                table: "WorkspaceSession",
                column: "AppUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceSession_CreatedBy",
                schema: "app",
                table: "WorkspaceSession",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceSession_EditorWorkspaceId_AppUserId",
                schema: "app",
                table: "WorkspaceSession",
                columns: new[] { "EditorWorkspaceId", "AppUserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceSession_Uid",
                schema: "app",
                table: "WorkspaceSession",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceSession_UpdatedBy",
                schema: "app",
                table: "WorkspaceSession",
                column: "UpdatedBy");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceFile",
                schema: "app");

            migrationBuilder.DropTable(
                name: "WorkspaceFolder",
                schema: "app");

            migrationBuilder.DropTable(
                name: "WorkspaceSession",
                schema: "app");

            migrationBuilder.DropTable(
                name: "EditorWorkspace",
                schema: "app");
        }
    }
}
