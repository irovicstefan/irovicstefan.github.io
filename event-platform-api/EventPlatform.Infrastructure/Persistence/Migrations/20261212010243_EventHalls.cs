using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EventPlatform.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// An event may have several halls: event_layouts gets its own id (one copy per event and hall,
    /// soft-deletable) and event_layout_items point at their layout instead of the event. Existing
    /// layouts keep their tables and the organizer's choices.
    /// </summary>
    public partial class EventHalls : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_event_layout_items_event_layouts_event_id",
                table: "event_layout_items");

            migrationBuilder.DropPrimaryKey(
                name: "pk_event_layouts",
                table: "event_layouts");

            migrationBuilder.RenameColumn(
                name: "event_id",
                table: "event_layout_items",
                newName: "event_layout_id");

            migrationBuilder.RenameIndex(
                name: "ix_event_layout_items_event_id",
                table: "event_layout_items",
                newName: "ix_event_layout_items_event_layout_id");

            // Filled for the existing rows, then required; no default stays on the column.
            migrationBuilder.AddColumn<Guid>(
                name: "id",
                table: "event_layouts",
                type: "uuid",
                nullable: true);

            migrationBuilder.Sql("UPDATE event_layouts SET id = gen_random_uuid();");

            migrationBuilder.AlterColumn<Guid>(
                name: "id",
                table: "event_layouts",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "deleted_at_utc",
                table: "event_layouts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "deleted_by_user_id",
                table: "event_layouts",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "pk_event_layouts",
                table: "event_layouts",
                column: "id");

            // The renamed column still holds the event id: point every item at its event's layout.
            migrationBuilder.Sql(
                """
                UPDATE event_layout_items AS item
                SET event_layout_id = layout.id
                FROM event_layouts AS layout
                WHERE layout.event_id = item.event_layout_id;
                """);

            migrationBuilder.CreateIndex(
                name: "ix_event_layouts_deleted_by_user_id",
                table: "event_layouts",
                column: "deleted_by_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_event_layouts_event_id_hall_id",
                table: "event_layouts",
                columns: new[] { "event_id", "hall_id" },
                unique: true,
                filter: "deleted_at_utc IS NULL");

            migrationBuilder.AddForeignKey(
                name: "fk_event_layout_items_event_layouts_event_layout_id",
                table: "event_layout_items",
                column: "event_layout_id",
                principalTable: "event_layouts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_event_layouts_users_deleted_by_user_id",
                table: "event_layouts",
                column: "deleted_by_user_id",
                principalTable: "users",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        /// <remarks>One layout per event again: keeps each event's first hall still in use (by copy
        /// time) and deletes its other halls and removed halls with their items.</remarks>
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_event_layout_items_event_layouts_event_layout_id",
                table: "event_layout_items");

            migrationBuilder.DropForeignKey(
                name: "fk_event_layouts_users_deleted_by_user_id",
                table: "event_layouts");

            migrationBuilder.Sql(
                """
                CREATE TEMPORARY TABLE dropped_event_layouts ON COMMIT DROP AS
                SELECT layout.id FROM event_layouts AS layout
                WHERE layout.deleted_at_utc IS NOT NULL OR EXISTS (
                    SELECT 1 FROM event_layouts AS other
                    WHERE other.event_id = layout.event_id AND other.deleted_at_utc IS NULL
                        AND (other.copied_at_utc, other.id) < (layout.copied_at_utc, layout.id));
                DELETE FROM event_layout_items WHERE event_layout_id IN (SELECT id FROM dropped_event_layouts);
                DELETE FROM event_layouts WHERE id IN (SELECT id FROM dropped_event_layouts);
                UPDATE event_layout_items AS item
                SET event_layout_id = layout.event_id
                FROM event_layouts AS layout
                WHERE layout.id = item.event_layout_id;
                """);

            migrationBuilder.DropPrimaryKey(
                name: "pk_event_layouts",
                table: "event_layouts");

            migrationBuilder.DropIndex(
                name: "ix_event_layouts_deleted_by_user_id",
                table: "event_layouts");

            migrationBuilder.DropIndex(
                name: "ix_event_layouts_event_id_hall_id",
                table: "event_layouts");

            migrationBuilder.DropColumn(
                name: "id",
                table: "event_layouts");

            migrationBuilder.DropColumn(
                name: "deleted_at_utc",
                table: "event_layouts");

            migrationBuilder.DropColumn(
                name: "deleted_by_user_id",
                table: "event_layouts");

            migrationBuilder.RenameColumn(
                name: "event_layout_id",
                table: "event_layout_items",
                newName: "event_id");

            migrationBuilder.RenameIndex(
                name: "ix_event_layout_items_event_layout_id",
                table: "event_layout_items",
                newName: "ix_event_layout_items_event_id");

            migrationBuilder.AddPrimaryKey(
                name: "pk_event_layouts",
                table: "event_layouts",
                column: "event_id");

            migrationBuilder.AddForeignKey(
                name: "fk_event_layout_items_event_layouts_event_id",
                table: "event_layout_items",
                column: "event_id",
                principalTable: "event_layouts",
                principalColumn: "event_id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
