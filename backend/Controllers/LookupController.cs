using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using System.Reflection;

namespace backend.Controllers;

[ApiController]
[Route("api/lookup")]
public class LookupController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public LookupController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/lookup/{model}
    [HttpGet("{model}")]
    public async Task<IActionResult> GetLookup(string model)
    {
        var type = GetModelType(model);
        if (type == null)
            return NotFound($"Model '{model}' not found.");

        var queryable = GetQueryable(type);

        var idProp = type.GetProperty("Id");
        if (idProp == null)
            return BadRequest("Model must contain Id property.");

        var displayProp = GetDisplayProperty(type);
        if (displayProp == null)
            return BadRequest("No suitable display field found.");

        var result = new List<object>();

        foreach (var entity in await queryable.Cast<object>().ToListAsync())
        {
            result.Add(new
            {
                Id = idProp.GetValue(entity),
                Display = displayProp.GetValue(entity)?.ToString()
            });
        }

        return Ok(result);
    }

    // --------------------------
    // 🔧 Helpers
    // --------------------------

    private Type? GetModelType(string modelName)
    {
        return Assembly.GetExecutingAssembly()
            .GetTypes()
            .FirstOrDefault(t =>
                t.Namespace == "backend.Models" &&
                t.IsClass &&
                t.Name.Equals(modelName, StringComparison.OrdinalIgnoreCase));
    }

    private IQueryable GetQueryable(Type type)
    {
        var method = typeof(DbContext)
            .GetMethod(nameof(DbContext.Set), Type.EmptyTypes)!
            .MakeGenericMethod(type);

        return (IQueryable)method.Invoke(_context, null)!;
    }

    private PropertyInfo? GetDisplayProperty(Type type)
    {
        // 1️⃣ Если есть Name — используем его
        var nameProp = type.GetProperty("Name");
        if (nameProp != null && nameProp.PropertyType == typeof(string))
            return nameProp;

        // 2️⃣ Иначе берём первое string поле
        return type.GetProperties()
            .FirstOrDefault(p => p.PropertyType == typeof(string));
    }
}