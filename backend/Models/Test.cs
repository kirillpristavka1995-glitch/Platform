using System;

namespace backend.Models;
public class Test
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public string? Example { get; set; }
    public Guid? Test1Id { get; set; }
    public Test1? Test1 { get; set; }
}