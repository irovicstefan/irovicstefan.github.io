using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EventPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class GuestTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "table_id",
                table: "guests",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_guests_table_id",
                table: "guests",
                column: "table_id");

            migrationBuilder.AddForeignKey(
                name: "fk_guests_event_layout_items_table_id",
                table: "guests",
                column: "table_id",
                principalTable: "event_layout_items",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_guests_event_layout_items_table_id",
                table: "guests");

            migrationBuilder.DropIndex(
                name: "ix_guests_table_id",
                table: "guests");

            migrationBuilder.DropColumn(
                name: "table_id",
                table: "guests");
        }
    }
}
