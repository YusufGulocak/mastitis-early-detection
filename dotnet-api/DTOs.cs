namespace MastitisAPI.Models.DTOs;

// ─── Prediction ────────────────────────────────────────────────────────────

public record PredictionRequestDto(
    string?  CowId,
    float    SomaticCellCount,
    float    MilkConductivity,
    float    MilkTemperature,
    float    MilkYield,
    float    MilkYieldChangePct,
    int      LactationNumber,
    int      DaysInMilk,
    float?   Scc7DayAvg,
    float?   Yield7DayAvg
);

public record PredictionResponseDto(
    string?  CowId,
    float    MastitisProbability,
    string   RiskLevel,
    string   Recommendation,
    string   ModelVersion,
    DateTime PredictedAt
);

public record BatchPredictionRequestDto(List<PredictionRequestDto> Records);

public record BatchPredictionResponseDto(
    List<PredictionResponseDto> Results,
    int TotalCount,
    int HighRiskCount,
    int MediumRiskCount,
    int LowRiskCount
);

// ─── Animal ────────────────────────────────────────────────────────────────

public record CreateAnimalDto(
    string TagNo,
    string Breed,
    int    BirthYear,
    int    LactationNumber
);

public record AnimalDto(
    int     Id,
    string  TagNo,
    string  Breed,
    int     BirthYear,
    int     LactationNumber,
    bool    IsActive
);

// ─── Measurement ───────────────────────────────────────────────────────────

public record CreateMeasurementDto(
    int      AnimalId,
    DateTime MeasuredAt,
    float    SomaticCellCount,
    float    MilkConductivity,
    float    MilkTemperature,
    float    MilkYield,
    int      DaysInMilk
);

// ─── Dashboard ─────────────────────────────────────────────────────────────

public record DashboardSummaryDto(
    int TotalAnimals,
    int HighRiskToday,
    int MediumRiskToday,
    int LowRiskToday,
    float AverageScc,
    List<RiskTrendDto> WeeklyTrend
);

public record RiskTrendDto(string Date, int High, int Medium, int Low);
