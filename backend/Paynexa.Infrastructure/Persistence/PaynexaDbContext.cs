using Microsoft.EntityFrameworkCore;
using Paynexa.Domain.Entities;

namespace Paynexa.Infrastructure.Persistence;

public class PaynexaDbContext : DbContext
{
    public PaynexaDbContext(
        DbContextOptions<PaynexaDbContext> options)
        : base(options)
    {
    }

    // Each DbSet = one table in your database
    public DbSet<User> Users => Set<User>();
    public DbSet<Transfer> Transfers => Set<Transfer>();
    public DbSet<Recipient> Recipients => Set<Recipient>();

    protected override void OnModelCreating(
        ModelBuilder builder)
    {
        // Transfer table settings
        builder.Entity<Transfer>(entity =>
        {
            entity.HasKey(t => t.Id);
            entity.Property(t => t.SendAmount)
                  .HasPrecision(18, 4);
            entity.Property(t => t.ReceiveAmount)
                  .HasPrecision(18, 4);
            entity.Property(t => t.ExchangeRate)
                  .HasPrecision(18, 6);

            // One User has many Transfers
            entity.HasOne(t => t.User)
                  .WithMany(u => u.Transfers)
                  .HasForeignKey(t => t.UserId);
        });

        base.OnModelCreating(builder);
    }
}