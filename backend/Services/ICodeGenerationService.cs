namespace backend.Services;

public interface ICodeGenerationService
{
    Task<string> CreateModelAsync(string className);

    Task AddPropertyAsync(
        string className,
        string propertyName,
        PropertyType propertyType,
        bool isRequired,
        string? targetClassName = null);
}