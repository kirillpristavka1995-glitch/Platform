using Microsoft.AspNetCore.Mvc;
using backend.Services;
using backend.DTOs;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CodeGenerationController : ControllerBase
{
    private readonly ICodeGenerationService _service;

    public CodeGenerationController(ICodeGenerationService service)
    {
        _service = service;
    }

    [HttpPost("create-model")]
    public async Task<IActionResult> CreateModel(
        [FromBody] CreateModelRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ClassName))
            return BadRequest("ClassName is required");

        try
        {
            var path = await _service.CreateModelAsync(request.ClassName);

            return Ok(new
            {
                Message = "Model created successfully",
                Path = path
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, ex.Message);
        }
    }

    [HttpPost("add-property")]
    public async Task<IActionResult> AddProperty(
        [FromBody] AddPropertyRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ClassName))
            return BadRequest("ClassName is required");

        if (string.IsNullOrWhiteSpace(request.PropertyName))
            return BadRequest("PropertyName is required");

        // 🔥 если Reference — проверяем TargetClassName
        if (request.PropertyType == PropertyType.Reference &&
            string.IsNullOrWhiteSpace(request.TargetClassName))
        {
            return BadRequest("TargetClassName is required for Reference type");
        }

        try
        {
            await _service.AddPropertyAsync(
                request.ClassName,
                request.PropertyName,
                request.PropertyType,
                request.IsRequired,
                request.TargetClassName);

            return Ok(new
            {
                Message = "Property added successfully"
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, ex.Message);
        }
    }
}