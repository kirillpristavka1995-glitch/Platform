namespace backend.DTOs;

public class AddPropertyRequest
{
    public string ClassName { get; set; } = default!;
    public string PropertyName { get; set; } = default!;
    public PropertyType PropertyType { get; set; }
    public bool IsRequired { get; set; }
    public string? TargetClassName { get; set; }
}