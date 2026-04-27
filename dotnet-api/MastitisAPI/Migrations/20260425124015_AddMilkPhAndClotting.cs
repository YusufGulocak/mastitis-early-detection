using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MastitisAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddMilkPhAndClotting : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Clotting",
                table: "Measurements",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<float>(
                name: "MilkPh",
                table: "Measurements",
                type: "REAL",
                nullable: false,
                defaultValue: 0f);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Clotting",
                table: "Measurements");

            migrationBuilder.DropColumn(
                name: "MilkPh",
                table: "Measurements");
        }
    }
}
