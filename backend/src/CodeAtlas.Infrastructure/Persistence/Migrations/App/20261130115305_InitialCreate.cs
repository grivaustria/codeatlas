using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CodeAtlas.Infrastructure.Persistence.Migrations.App
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "app");

            migrationBuilder.CreateTable(
                name: "AppUser",
                schema: "app",
                columns: table => new
                {
                    AppUserId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserName = table.Column<string>(type: "character varying(64)", unicode: false, maxLength: 64, nullable: false),
                    Email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    PasswordHash = table.Column<string>(type: "character varying(512)", unicode: false, maxLength: 512, nullable: false),
                    LastLoginAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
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
                    table.PrimaryKey("PK_AppUser", x => x.AppUserId);
                    table.ForeignKey(
                        name: "FK_AppUser_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_AppUser_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                });

            migrationBuilder.CreateTable(
                name: "RefreshToken",
                schema: "app",
                columns: table => new
                {
                    RefreshTokenId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AppUserId = table.Column<int>(type: "integer", nullable: false),
                    TokenHash = table.Column<string>(type: "character varying(64)", unicode: false, maxLength: 64, nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RevokedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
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
                    table.PrimaryKey("PK_RefreshToken", x => x.RefreshTokenId);
                    table.ForeignKey(
                        name: "FK_RefreshToken_AppUser_AppUserId",
                        column: x => x.AppUserId,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RefreshToken_AppUser_CreatedBy",
                        column: x => x.CreatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                    table.ForeignKey(
                        name: "FK_RefreshToken_AppUser_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalSchema: "app",
                        principalTable: "AppUser",
                        principalColumn: "AppUserId");
                });

            migrationBuilder.CreateIndex(
                name: "IX_AppUser_CreatedBy",
                schema: "app",
                table: "AppUser",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AppUser_Uid",
                schema: "app",
                table: "AppUser",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AppUser_UpdatedBy",
                schema: "app",
                table: "AppUser",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AppUser_UserName",
                schema: "app",
                table: "AppUser",
                column: "UserName",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RefreshToken_AppUserId",
                schema: "app",
                table: "RefreshToken",
                column: "AppUserId");

            migrationBuilder.CreateIndex(
                name: "IX_RefreshToken_CreatedBy",
                schema: "app",
                table: "RefreshToken",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_RefreshToken_TokenHash",
                schema: "app",
                table: "RefreshToken",
                column: "TokenHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RefreshToken_Uid",
                schema: "app",
                table: "RefreshToken",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RefreshToken_UpdatedBy",
                schema: "app",
                table: "RefreshToken",
                column: "UpdatedBy");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RefreshToken",
                schema: "app");

            migrationBuilder.DropTable(
                name: "AppUser",
                schema: "app");
        }
    }
}
