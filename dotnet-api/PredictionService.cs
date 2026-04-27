using MastitisAPI.Data;
using MastitisAPI.Models;
using MastitisAPI.Models.DTOs;
using Microsoft.EntityFrameworkCore;

namespace MastitisAPI.Services;

public interface IPredictionService
{
    Task<PredictionResponseDto?> PredictAndSaveAsync(int animalId, PredictionRequestDto dto);
    Task<List<PredictionResponseDto>> GetHistoryAsync(int animalId, int days = 30);
    Task<DashboardSummaryDto> GetDashboardSummaryAsync();
}

public class PredictionService(
    AppDbContext db,
    IMLService mlService,
    ILogger<PredictionService> logger) : IPredictionService
{
    public async Task<PredictionResponseDto?> PredictAndSaveAsync(int animalId, PredictionRequestDto dto)
    {
        var result = await mlService.PredictAsync(dto);
        if (result is null) return null;

        var riskEnum = result.RiskLevel switch
        {
            "HIGH"   => RiskLevel.High,
            "MEDIUM" => RiskLevel.Medium,
            _        => RiskLevel.Low,
        };

        var log = new PredictionLog
        {
            AnimalId             = animalId,
            MastitisProbability  = result.MastitisProbability,
            RiskLevel            = riskEnum,
            Recommendation       = result.Recommendation,
            ModelVersion         = result.ModelVersion,
            PredictedAt          = DateTime.UtcNow,
        };

        db.Predictions.Add(log);
        await db.SaveChangesAsync();

        logger.LogInformation("Hayvan {AnimalId}: {Risk} risk ({Prob:P0})",
            animalId, riskEnum, result.MastitisProbability);

        return result with { PredictedAt = log.PredictedAt };
    }

    public async Task<List<PredictionResponseDto>> GetHistoryAsync(int animalId, int days = 30)
    {
        var since = DateTime.UtcNow.AddDays(-days);
        return await db.Predictions
            .Where(p => p.AnimalId == animalId && p.PredictedAt >= since)
            .OrderByDescending(p => p.PredictedAt)
            .Select(p => new PredictionResponseDto(
                p.Animal.TagNo,
                p.MastitisProbability,
                p.RiskLevel.ToString().ToUpper(),
                p.Recommendation,
                p.ModelVersion,
                p.PredictedAt))
            .ToListAsync();
    }

    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync()
    {
        var today = DateTime.UtcNow.Date;

        var todayPreds = await db.Predictions
            .Where(p => p.PredictedAt >= today)
            .ToListAsync();

        var totalAnimals = await db.Animals.CountAsync(a => a.IsActive);
        var avgScc = await db.Measurements
            .Where(m => m.MeasuredAt >= today.AddDays(-7))
            .AverageAsync(m => (float?)m.SomaticCellCount) ?? 0;

        // Son 7 gün trend
        var weeklyTrend = Enumerable.Range(0, 7).Select(i =>
        {
            var date = today.AddDays(-i);
            var dayPreds = db.Predictions
                .Where(p => p.PredictedAt.Date == date)
                .ToList();
            return new RiskTrendDto(
                date.ToString("MM/dd"),
                dayPreds.Count(p => p.RiskLevel == RiskLevel.High),
                dayPreds.Count(p => p.RiskLevel == RiskLevel.Medium),
                dayPreds.Count(p => p.RiskLevel == RiskLevel.Low));
        }).Reverse().ToList();

        return new DashboardSummaryDto(
            totalAnimals,
            todayPreds.Count(p => p.RiskLevel == RiskLevel.High),
            todayPreds.Count(p => p.RiskLevel == RiskLevel.Medium),
            todayPreds.Count(p => p.RiskLevel == RiskLevel.Low),
            avgScc,
            weeklyTrend);
    }
}
