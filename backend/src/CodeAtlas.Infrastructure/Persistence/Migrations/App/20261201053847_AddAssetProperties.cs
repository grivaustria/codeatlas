using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddAssetProperties : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AssetProperty",
                schema: "app",
                columns: table => new
                {
                    AssetPropertyId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetVersionId = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "character varying(64)", unicode: false, maxLength: 64, nullable: false),
                    Label = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Kind = table.Column<string>(type: "character varying(16)", unicode: false, maxLength: 16, nullable: false),
                    SchemaJson = table.Column<string>(type: "jsonb", nullable: true),
                    DefaultValueJson = table.Column<string>(type: "jsonb", nullable: true),
                    IsRequired = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.PrimaryKey("PK_AssetProperty", x => x.AssetPropertyId);
                    table.ForeignKey(
                        name: "FK_AssetProperty_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetProperty_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetProperty_AssetVersion_AssetVersionId",
                        column: x => x.AssetVersionId,
                        principalSchema: "app",
                        principalTable: "AssetVersion",
                        principalColumn: "AssetVersionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AssetProperty_AssetVersionId_Name",
                schema: "app",
                table: "AssetProperty",
                columns: new[] { "AssetVersionId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetProperty_CreatedBy",
                schema: "app",
                table: "AssetProperty",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetProperty_Uid",
                schema: "app",
                table: "AssetProperty",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetProperty_UpdatedBy",
                schema: "app",
                table: "AssetProperty",
                column: "UpdatedBy");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AssetProperty",
                schema: "app");
        }
    }
}
