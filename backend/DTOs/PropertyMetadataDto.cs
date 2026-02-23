namespace backend.DTOs;

public class PropertyMetadataDto
{
    public string Name { get; set; } = default!;
    public string Type { get; set; } = default!;
    public bool IsNullable { get; set; }

    public bool IsReference { get; set; }
    public string? ReferenceTarget { get; set; }
}