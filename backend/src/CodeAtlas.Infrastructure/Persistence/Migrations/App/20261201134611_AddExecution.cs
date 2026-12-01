using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddExecution : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ExecutionJob",
                schema: "app",
                columns: table => new
                {
                    ExecutionJobId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EditorWorkspaceId = table.Column<int>(type: "integer", nullable: true),
                    AssetVersionId = table.Column<int>(type: "integer", nullable: true),
                    Runtime = table.Column<string>(type: "character varying(32)", unicode: false, maxLength: 32, nullable: false),
                    Status = table.Column<string>(type: "character varying(16)", unicode: false, maxLength: 16, nullable: false),
                    FilesJson = table.Column<string>(type: "text", nullable: false),
                    EntryPath = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: true),
                    TimeoutMs = table.Column<int>(type: "integer", nullable: false),
                    MemoryLimitMb = table.Column<int>(type: "integer", nullable: false),
                    CpuLimit = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: false),
                    QueuedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    StartedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    FinishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    WorkerName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    CancelRequested = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.PrimaryKey("PK_ExecutionJob", x => x.ExecutionJobId);
                    table.ForeignKey(
                        name: "FK_ExecutionJob_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_ExecutionJob_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_ExecutionJob_AssetVersion_AssetVersionId",
                        column: x => x.AssetVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ExecutionJob_EditorWorkspace_EditorWorkspaceId",
                        column: x => x.EditorWorkspaceId,
                        principalSchema: "app",
                        principalTable: "EditorWorkspace",
                        principalColumn: "EditorWorkspaceId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ExecutionResult",
                schema: "app",
                columns: table => new
                {
                    ExecutionResultId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ExecutionJobId = table.Column<long>(type: "bigint", nullable: false),
                    ExitCode = table.Column<int>(type: "integer", nullable: true),
                    DurationMs = table.Column<int>(type: "integer", nullable: false),
                    Stdout = table.Column<string>(type: "text", nullable: false),
                    Stderr = table.Column<string>(type: "text", nullable: false),
                    StdoutTruncated = table.Column<bool>(type: "boolean", nullable: false),
                    StderrTruncated = table.Column<bool>(type: "boolean", nullable: false),
                    TestsJson = table.Column<string>(type: "jsonb", nullable: true),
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
                    table.PrimaryKey("PK_ExecutionResult", x => x.ExecutionResultId);
                    table.ForeignKey(
                        name: "FK_ExecutionResult_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_ExecutionResult_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_ExecutionResult_ExecutionJob_ExecutionJobId",
                        column: x => x.ExecutionJobId,
                        principalSchema: "app",
                        principalTable: "ExecutionJob",
                        principalColumn: "ExecutionJobId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionJob_AssetVersionId",
                schema: "app",
                table: "ExecutionJob",
                column: "AssetVersionId");

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionJob_CreatedBy_Status",
                schema: "app",
                table: "ExecutionJob",
                columns: new[] { "CreatedBy", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionJob_EditorWorkspaceId",
                schema: "app",
                table: "ExecutionJob",
                column: "EditorWorkspaceId");

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionJob_Status_QueuedAt",
                schema: "app",
                table: "ExecutionJob",
                columns: new[] { "Status", "QueuedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionJob_Uid",
                schema: "app",
                table: "ExecutionJob",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionJob_UpdatedBy",
                schema: "app",
                table: "ExecutionJob",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionResult_CreatedBy",
                schema: "app",
                table: "ExecutionResult",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionResult_ExecutionJobId",
                schema: "app",
                table: "ExecutionResult",
                column: "ExecutionJobId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionResult_Uid",
                schema: "app",
                table: "ExecutionResult",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ExecutionResult_UpdatedBy",
                schema: "app",
                table: "ExecutionResult",
                column: "UpdatedBy");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ExecutionResult",
                schema: "app");

            migrationBuilder.DropTable(
                name: "ExecutionJob",
                schema: "app");
        }
    }
}
