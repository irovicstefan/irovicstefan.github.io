using EventPlatform.Application.Common;
using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal static class SoftDeleteConfiguration
{
    // Name of the global query filter; IgnoreQueryFilters([Filter]) reads deleted rows on purpose, of
    // every table in that query.
    internal const string Filter = "SoftDelete";

    internal static void IsSoftDeletable<T>(this EntityTypeBuilder<T> builder) where T : class, ISoftDeletable
    {
        builder.HasQueryFilter(Filter, item => item.DeletedAtUtc == null);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(item => item.DeletedByUserId).OnDelete(DeleteBehavior.Restrict);
    }
}
