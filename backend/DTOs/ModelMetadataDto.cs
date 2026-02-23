namespace backend.DTOs;

public class ModelMetadataDto
{
    public string Name { get; set; } = default!;
    public List<PropertyMetadataDto> Properties { get; set; } = new();
}