using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WashGo.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPixKey : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PixChave",
                table: "CarWashes",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PixTipoChave",
                table: "CarWashes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PagamentoInformadoEm",
                table: "Bookings",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PagoEm",
                table: "Bookings",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PixChave",
                table: "CarWashes");

            migrationBuilder.DropColumn(
                name: "PixTipoChave",
                table: "CarWashes");

            migrationBuilder.DropColumn(
                name: "PagamentoInformadoEm",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "PagoEm",
                table: "Bookings");
        }
    }
}
