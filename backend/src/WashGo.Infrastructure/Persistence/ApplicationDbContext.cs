using Microsoft.EntityFrameworkCore;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;

namespace WashGo.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<CarWash> CarWashes => Set<CarWash>();
    public DbSet<BusinessHours> Horarios => Set<BusinessHours>();
    public DbSet<ServiceType> ServiceTypes => Set<ServiceType>();
    public DbSet<ServicePrice> ServicePrices => Set<ServicePrice>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Review> Reviews => Set<Review>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("Users");

            entity.HasKey(u => u.Id);

            entity.Property(u => u.Nome)
                .IsRequired()
                .HasMaxLength(150);

            entity.Property(u => u.Email)
                .IsRequired()
                .HasMaxLength(200);

            entity.HasIndex(u => u.Email)
                .IsUnique();

            entity.Property(u => u.SenhaHash)
                .IsRequired();

            entity.Property(u => u.Telefone)
                .IsRequired()
                .HasMaxLength(20);

            entity.Property(u => u.Foto)
                .HasMaxLength(500);

            entity.Property(u => u.TipoUsuario)
                .IsRequired();

            entity.Property(u => u.Cidade).HasMaxLength(80);
            entity.Property(u => u.Estado).HasMaxLength(2);
        });

        modelBuilder.Entity<Vehicle>()
        .HasQueryFilter(v => !v.IsDeleted);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

    }
}
