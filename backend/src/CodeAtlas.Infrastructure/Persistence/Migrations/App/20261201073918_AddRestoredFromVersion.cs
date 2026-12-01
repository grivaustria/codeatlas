using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddRestoredFromVersion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "RestoredFromVersionId",
                schema: "app",
                table: "AssetVersion",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssetVersion_RestoredFromVersionId",
                schema: "app",
                table: "AssetVersion",
                column: "RestoredFromVersionId");

            migrationBuilder.AddForeignKey(
                name: "FK_AssetVersion_AssetVersion_RestoredFromVersionId",
                schema: "app",
                table: "AssetVersion",
                column: "RestoredFromVersionId",
                principalSchema: "app",
                principalTable: "AssetVersion",
                principalColumn: "AssetVersionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AssetVersion_AssetVersion_RestoredFromVersionId",
                schema: "app",
                table: "AssetVersion");

            migrationBuilder.DropIndex(
                name: "IX_AssetVersion_RestoredFromVersionId",
                schema: "app",
                table: "AssetVersion");

            migrationBuilder.DropColumn(
                name: "RestoredFromVersionId",
                schema: "app",
                table: "AssetVersion");
        }
    }
}
