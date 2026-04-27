using Microsoft.EntityFrameworkCore;
using MastitisAPI.Models;

namespace MastitisAPI.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Animal>          Animals      { get; set; }
    public DbSet<MilkMeasurement> Measurements { get; set; }
    public DbSet<PredictionLog>   Predictions  { get; set; }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<Animal>(e =>
        {
            e.HasIndex(a => a.TagNo).IsUnique();
            e.Property(a => a.TagNo).HasMaxLength(50);
            e.Property(a => a.Breed).HasMaxLength(100);
        });

        mb.Entity<MilkMeasurement>(e =>
        {
            e.HasOne(m => m.Animal)
             .WithMany(a => a.Measurements)
             .HasForeignKey(m => m.AnimalId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(m => new { m.AnimalId, m.MeasuredAt });
        });

        mb.Entity<PredictionLog>(e =>
        {
            e.HasOne(p => p.Animal)
             .WithMany(a => a.Predictions)
             .HasForeignKey(p => p.AnimalId)
             .OnDelete(DeleteBehavior.Cascade);

            e.Property(p => p.RiskLevel).HasConversion<string>();
        });
    }
}
