using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WashGo.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddBookingPriceAndDuration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<TimeSpan>(
                name: "DuracaoMinutos",
                table: "Bookings",
                type: "interval",
                nullable: false,
                defaultValue: new TimeSpan(0, 0, 0, 0, 0));

            migrationBuilder.AddColumn<decimal>(
                name: "Valor",
                table: "Bookings",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DuracaoMinutos",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "Valor",
                table: "Bookings");
        }
    }
}
