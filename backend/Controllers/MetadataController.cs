using Microsoft.AspNetCore.Mvc;
using backend.Services;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MetadataController : ControllerBase
{
    private readonly MetadataService _metadataService;

    public MetadataController(MetadataService metadataService)
    {
        _metadataService = metadataService;
    }

    [HttpGet("models")]
    public IActionResult GetModels()
    {
        var models = _metadataService.GetModelNames();
        return Ok(models);
    }

    [HttpGet("models/{modelName}")]
    public IActionResult GetModel(string modelName)
    {
        var model = _metadataService.GetModelMetadata(modelName);

        if (model == null)
            return NotFound();

        return Ok(model);
    }
}