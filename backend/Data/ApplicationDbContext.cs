using Microsoft.EntityFrameworkCore;

namespace backend.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var modelTypes = typeof(ApplicationDbContext).Assembly
            .GetTypes()
            .Where(t => t.Namespace == "backend.Models" && t.IsClass);

        foreach (var type in modelTypes)
        {
            modelBuilder.Entity(type);
        }
    }
}