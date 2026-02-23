using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using System.Reflection;
using System.Text.Json;

namespace backend.Controllers;

[ApiController]
[Route("api/data")]
public class DataController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public DataController(ApplicationDbContext context)
    {
        _context = context;
    }

    // ============================
    // GET ALL
    // ============================
    [HttpGet("{model}")]
    public async Task<IActionResult> GetAll(string model)
    {
        var type = GetModelType(model);
        if (type == null)
            return NotFound($"Model '{model}' not found");

        var query = GetQueryable(type);

        var result = await query
            .Cast<object>()
            .ToListAsync();

        return Ok(result);
    }

    // ============================
    // GET BY ID
    // ============================
    [HttpGet("{model}/{id:guid}")]
    public async Task<IActionResult> GetById(string model, Guid id)
    {
        var type = GetModelType(model);
        if (type == null)
            return NotFound();

        var entity = await _context.FindAsync(type, id);
        if (entity == null)
            return NotFound();

        return Ok(entity);
    }

    // ============================
    // CREATE
    // ============================
    [HttpPost("{model}")]
    public async Task<IActionResult> Create(string model, [FromBody] JsonElement json)
    {
        var type = GetModelType(model);
        if (type == null)
            return NotFound();

        var entity = Activator.CreateInstance(type);
        if (entity == null)
            return BadRequest("Cannot create instance");

        MapProperties(entity, json);

        _context.Add(entity);
        await _context.SaveChangesAsync();

        return Ok(entity);
    }

    // ============================
    // UPDATE
    // ============================
    [HttpPut("{model}/{id:guid}")]
    public async Task<IActionResult> Update(string model, Guid id, [FromBody] JsonElement json)
    {
        var type = GetModelType(model);
        if (type == null)
            return NotFound();

        var entity = await _context.FindAsync(type, id);
        if (entity == null)
            return NotFound();

        MapProperties(entity, json);

        await _context.SaveChangesAsync();

        return Ok(entity);
    }

    // ============================
    // DELETE
    // ============================
    [HttpDelete("{model}/{id:guid}")]
    public async Task<IActionResult> Delete(string model, Guid id)
    {
        var type = GetModelType(model);
        if (type == null)
            return NotFound();

        var entity = await _context.FindAsync(type, id);
        if (entity == null)
            return NotFound();

        _context.Remove(entity);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // ==================================================
    // ================== HELPERS =======================
    // ==================================================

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

    private void MapProperties(object entity, JsonElement json)
    {
        var type = entity.GetType();
        var properties = type.GetProperties(BindingFlags.Public | BindingFlags.Instance);

        foreach (var prop in properties)
        {
            if (!json.TryGetProperty(prop.Name, out var value))
                continue;

            if (prop.Name == "Id")
                continue;

            if (value.ValueKind == JsonValueKind.Null)
            {
                prop.SetValue(entity, null);
                continue;
            }

            var targetType = Nullable.GetUnderlyingType(prop.PropertyType) 
                            ?? prop.PropertyType;

            object? converted = null;

            try
            {
                if (targetType == typeof(Guid))
                {
                    var str = value.GetString();

                    if (string.IsNullOrWhiteSpace(str))
                    {
                        converted = null;
                    }
                    else if (Guid.TryParse(str, out var guid))
                    {
                        converted = guid;
                    }
                    else
                    {
                        throw new Exception($"Invalid GUID format for {prop.Name}");
                    }
                }
                else if (targetType == typeof(string))
                    converted = value.GetString();

                else if (targetType == typeof(int))
                    converted = value.GetInt32();

                else if (targetType == typeof(long))
                    converted = value.GetInt64();

                else if (targetType == typeof(bool))
                    converted = value.GetBoolean();

                else if (targetType == typeof(decimal))
                    converted = value.GetDecimal();

                else if (targetType == typeof(double))
                    converted = value.GetDouble();

                else if (targetType == typeof(DateTime))
                    converted = value.GetDateTime();
            }
            catch (Exception ex)
            {
                throw new Exception(
                    $"Error mapping property '{prop.Name}': {ex.Message}");
            }

            prop.SetValue(entity, converted);
        }
    }
}