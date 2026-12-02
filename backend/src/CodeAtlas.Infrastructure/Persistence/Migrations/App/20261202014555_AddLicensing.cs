using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class AddLicensing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CopyrightHolder",
                schema: "app",
                table: "Asset",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CopyrightYear",
                schema: "app",
                table: "Asset",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LicenseId",
                schema: "app",
                table: "Asset",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "License",
                schema: "app",
                columns: table => new
                {
                    LicenseId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Code = table.Column<string>(type: "character varying(40)", unicode: false, maxLength: 40, nullable: false),
                    SpdxId = table.Column<string>(type: "character varying(64)", unicode: false, maxLength: 64, nullable: true),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Summary = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    Requirements = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    FullTextUrl = table.Column<string>(type: "character varying(300)", unicode: false, maxLength: 300, nullable: true),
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
                    table.PrimaryKey("PK_License", x => x.LicenseId);
                    table.ForeignKey(
                        name: "FK_License_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_License_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Asset_LicenseId",
                schema: "app",
                table: "Asset",
                column: "LicenseId");

            migrationBuilder.CreateIndex(
                name: "IX_License_Code",
                schema: "app",
                table: "License",
                column: "Code",
                unique: true,
                filter: "\"IsActive\" = TRUE");

            migrationBuilder.CreateIndex(
                name: "IX_License_CreatedBy",
                schema: "app",
                table: "License",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_License_Uid",
                schema: "app",
                table: "License",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_License_UpdatedBy",
                schema: "app",
                table: "License",
                column: "UpdatedBy");

            migrationBuilder.AddForeignKey(
                name: "FK_Asset_License_LicenseId",
                schema: "app",
                table: "Asset",
                column: "LicenseId",
                principalSchema: "app",
                principalTable: "License",
                principalColumn: "LicenseId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Asset_License_LicenseId",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropTable(
                name: "License",
                schema: "app");

            migrationBuilder.DropIndex(
                name: "IX_Asset_LicenseId",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropColumn(
                name: "CopyrightHolder",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropColumn(
                name: "CopyrightYear",
                schema: "app",
                table: "Asset");

            migrationBuilder.DropColumn(
                name: "LicenseId",
                schema: "app",
                table: "Asset");
        }
    }
}
