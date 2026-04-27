using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MastitisAPI.Data;
using MastitisAPI.Models;
using MastitisAPI.Models.DTOs;

namespace MastitisAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AnimalsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<AnimalDto>>> GetAll()
    {
        var animals = await db.Animals
            .Where(a => a.IsActive)
            .Select(a => new AnimalDto(a.Id, a.TagNo, a.Breed, a.BirthYear, a.LactationNumber, a.IsActive))
            .ToListAsync();
        return Ok(animals);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<AnimalDto>> GetById(int id)
    {
        var a = await db.Animals.FindAsync(id);
        if (a is null) return NotFound();
        return Ok(new AnimalDto(a.Id, a.TagNo, a.Breed, a.BirthYear, a.LactationNumber, a.IsActive));
    }

    [HttpPost]
    public async Task<ActionResult<AnimalDto>> Create([FromBody] CreateAnimalDto dto)
    {
        var animal = new Animal
        {
            TagNo           = dto.TagNo,
            Breed           = dto.Breed,
            BirthYear       = dto.BirthYear,
            LactationNumber = dto.LactationNumber,
        };
        db.Animals.Add(animal);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = animal.Id },
            new AnimalDto(animal.Id, animal.TagNo, animal.Breed, animal.BirthYear, animal.LactationNumber, animal.IsActive));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] CreateAnimalDto dto)
    {
        var animal = await db.Animals.FindAsync(id);
        if (animal is null) return NotFound();

        animal.TagNo           = dto.TagNo;
        animal.Breed           = dto.Breed;
        animal.BirthYear       = dto.BirthYear;
        animal.LactationNumber = dto.LactationNumber;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var animal = await db.Animals.FindAsync(id);
        if (animal is null) return NotFound();
        animal.IsActive = false;   // Soft delete
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id}/measurements")]
    public async Task<IActionResult> AddMeasurement(int id, [FromBody] CreateMeasurementDto dto)
    {
        var animal = await db.Animals.FindAsync(id);
        if (animal is null) return NotFound();

        var m = new MilkMeasurement
        {
            AnimalId         = id,
            MeasuredAt       = dto.MeasuredAt,
            SomaticCellCount = dto.SomaticCellCount,
            MilkConductivity = dto.MilkConductivity,
            MilkTemperature  = dto.MilkTemperature,
            MilkPh           = dto.MilkPh,
            MilkYield        = dto.MilkYield,
            Clotting         = dto.Clotting,
            DaysInMilk       = dto.DaysInMilk,
        };
        db.Measurements.Add(m);
        await db.SaveChangesAsync();
        return Ok(m);
    }

    [HttpGet("{id}/measurements")]
    public async Task<IActionResult> GetMeasurements(int id, [FromQuery] int days = 30)
    {
        var since = DateTime.UtcNow.AddDays(-days);
        var measurements = await db.Measurements
            .Where(m => m.AnimalId == id && m.MeasuredAt >= since)
            .OrderByDescending(m => m.MeasuredAt)
            .ToListAsync();
        return Ok(measurements);
    }
}
