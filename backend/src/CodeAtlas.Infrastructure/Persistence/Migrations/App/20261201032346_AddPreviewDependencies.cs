using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddPreviewDependencies : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PreviewDependency",
                schema: "app",
                columns: table => new
                {
                    PreviewDependencyId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Template = table.Column<string>(type: "character varying(16)", unicode: false, maxLength: 16, nullable: false),
                    PackageName = table.Column<string>(type: "character varying(214)", unicode: false, maxLength: 214, nullable: false),
                    VersionRange = table.Column<string>(type: "character varying(64)", unicode: false, maxLength: 64, nullable: false),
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
                    table.PrimaryKey("PK_PreviewDependency", x => x.PreviewDependencyId);
                    table.ForeignKey(
                        name: "FK_PreviewDependency_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_PreviewDependency_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                });

            migrationBuilder.CreateIndex(
                name: "IX_PreviewDependency_CreatedBy",
                schema: "app",
                table: "PreviewDependency",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_PreviewDependency_Template_PackageName",
                schema: "app",
                table: "PreviewDependency",
                columns: new[] { "Template", "PackageName" },
                unique: true,
                filter: "\"IsActive\" = TRUE");

            migrationBuilder.CreateIndex(
                name: "IX_PreviewDependency_Uid",
                schema: "app",
                table: "PreviewDependency",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PreviewDependency_UpdatedBy",
                schema: "app",
                table: "PreviewDependency",
                column: "UpdatedBy");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PreviewDependency",
                schema: "app");
        }
    }
}
