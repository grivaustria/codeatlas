using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddFavoritesAndViews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "LastViewedAt",
                schema: "app",
                table: "Asset",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ViewCount",
                schema: "app",
                table: "Asset",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "AssetFavorite",
                schema: "app",
                columns: table => new
                {
                    AssetFavoriteId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AssetId = table.Column<int>(type: "integer", nullable: false),
                    AppUserId = table.Column<int>(type: "integer", nullable: false),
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
                    table.PrimaryKey("PK_AssetFavorite", x => x.AssetFavoriteId);
                    table.ForeignKey(
                        name: "FK_AssetFavorite_AppUser_AppUserId",
                        column: x => x.AppUserId,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AssetFavorite_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetFavorite_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AssetFavorite_Asset_AssetId",
                        column: x => x.AssetId,
                        principalSchema: "app",
                        principalTable: "Asset",
                        principalColumn: "AssetId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AssetFavorite_AppUserId",
                schema: "app",
                table: "AssetFavorite",
                column: "AppUserId");

            migrationBuilder.CreateIndex(
                name: "IX_AssetFavorite_AssetId_AppUserId",
                schema: "app",
                table: "AssetFavorite",
                columns: new[] { "AssetId", "AppUserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetFavorite_CreatedBy",
                schema: "app",
                table: "AssetFavorite",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AssetFavorite_Uid",
                schema: "app",
                table: "AssetFavorite",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetFavorite_UpdatedBy",
                schema: "app",
                table: "AssetFavorite",
                column: "UpdatedBy");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AssetFavorite",
                schema: "app");

            migrationBuilder.DropColumn(
                name: "LastViewedAt",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropColumn(
                name: "ViewCount",
                schema: "app",
                table: "Asset");
        }
    }
}
