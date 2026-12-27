using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NutriTrack.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAiCallRecords : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AiCallRecords",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserAccountId = table.Column<Guid>(type: "uuid", nullable: false),
                    Provider = table.Column<string>(type: "text", nullable: false),
                    InputCost = table.Column<decimal>(type: "numeric", nullable: false),
                    OutputCost = table.Column<decimal>(type: "numeric", nullable: false),
                    OccurredAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AiCallRecords", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AiCallRecords_UserAccountId_OccurredAtUtc",
                table: "AiCallRecords",
                columns: new[] { "UserAccountId", "OccurredAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AiCallRecords");
        }
    }
}
