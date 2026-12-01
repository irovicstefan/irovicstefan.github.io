using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EventPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SoftDelete : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_event_memberships_events_event_id",
                table: "event_memberships");

            migrationBuilder.DropForeignKey(
                name: "fk_invitations_events_event_id",
                table: "invitations");

            migrationBuilder.DropForeignKey(
                name: "fk_invitations_venues_venue_organization_id",
                table: "invitations");

            migrationBuilder.DropForeignKey(
                name: "fk_venue_memberships_venues_venue_organization_id",
                table: "venue_memberships");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "deleted_at_utc",
                table: "venues",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "deleted_by_user_id",
                table: "venues",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "deleted_at_utc",
                table: "events",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "deleted_by_user_id",
                table: "events",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_venues_deleted_by_user_id",
                table: "venues",
                column: "deleted_by_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_events_deleted_by_user_id",
                table: "events",
                column: "deleted_by_user_id");

            migrationBuilder.AddForeignKey(
                name: "fk_event_memberships_events_event_id",
                table: "event_memberships",
                column: "event_id",
                principalTable: "events",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_events_users_deleted_by_user_id",
                table: "events",
                column: "deleted_by_user_id",
                principalTable: "users",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_invitations_events_event_id",
                table: "invitations",
                column: "event_id",
                principalTable: "events",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_invitations_venues_venue_organization_id",
                table: "invitations",
                column: "venue_organization_id",
                principalTable: "venues",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_venue_memberships_venues_venue_organization_id",
                table: "venue_memberships",
                column: "venue_organization_id",
                principalTable: "venues",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_venues_users_deleted_by_user_id",
                table: "venues",
                column: "deleted_by_user_id",
                principalTable: "users",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_event_memberships_events_event_id",
                table: "event_memberships");

            migrationBuilder.DropForeignKey(
                name: "fk_events_users_deleted_by_user_id",
                table: "events");

            migrationBuilder.DropForeignKey(
                name: "fk_invitations_events_event_id",
                table: "invitations");

            migrationBuilder.DropForeignKey(
                name: "fk_invitations_venues_venue_organization_id",
                table: "invitations");

            migrationBuilder.DropForeignKey(
                name: "fk_venue_memberships_venues_venue_organization_id",
                table: "venue_memberships");

            migrationBuilder.DropForeignKey(
                name: "fk_venues_users_deleted_by_user_id",
                table: "venues");

            migrationBuilder.DropIndex(
                name: "ix_venues_deleted_by_user_id",
                table: "venues");

            migrationBuilder.DropIndex(
                name: "ix_events_deleted_by_user_id",
                table: "events");

            migrationBuilder.DropColumn(
                name: "deleted_at_utc",
                table: "venues");

            migrationBuilder.DropColumn(
                name: "deleted_by_user_id",
                table: "venues");

            migrationBuilder.DropColumn(
                name: "deleted_at_utc",
                table: "events");

            migrationBuilder.DropColumn(
                name: "deleted_by_user_id",
                table: "events");

            migrationBuilder.AddForeignKey(
                name: "fk_event_memberships_events_event_id",
                table: "event_memberships",
                column: "event_id",
                principalTable: "events",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_invitations_events_event_id",
                table: "invitations",
                column: "event_id",
                principalTable: "events",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_invitations_venues_venue_organization_id",
                table: "invitations",
                column: "venue_organization_id",
                principalTable: "venues",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_venue_memberships_venues_venue_organization_id",
                table: "venue_memberships",
                column: "venue_organization_id",
                principalTable: "venues",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
