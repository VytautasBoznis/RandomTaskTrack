using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Dtos.Tasks;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Plants;

/// <summary>
/// Reads one plant back with its schedule and its tasks. Every write operation
/// ends this way, so the card the UI re-renders is the plant as it now stands
/// rather than the request echoed back.
/// </summary>
internal static class PlantLoader
{
    public static async Task<PlantDto> LoadAsync(Guid plantId, IPlantsRepository plantsRepository, IUnitOfWork unitOfWork)
    {
        Plant plant = await plantsRepository.GetByIdAsync(plantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {plantId}", ExceptionCodes.PLANT_NOT_FOUND);

        Guid[] ids = [plant.Id];

        return PlantMapper.ToDto(
            plant,
            await plantsRepository.GetPendingTasksAsync(ids, unitOfWork),
            await plantsRepository.GetCareRecurrencesAsync(ids, unitOfWork),
            await plantsRepository.GetPhotosAsync(ids, unitOfWork),
            await plantsRepository.GetHealthChecksAsync(ids, unitOfWork),
            await plantsRepository.GetCheckInsAsync(ids, unitOfWork),
            await plantsRepository.GetCareLogAsync(ids, unitOfWork),
            await plantsRepository.GetNeedsAsync(ids, unitOfWork));
    }

    /// <summary>
    /// The same for a list. One query per kind of thing rather than one per plant.
    /// </summary>
    public static async Task<List<PlantDto>> LoadAsync(List<Plant> plants, IPlantsRepository plantsRepository, IUnitOfWork unitOfWork)
    {
        if (plants.Count == 0)
        {
            return [];
        }

        Guid[] ids = plants.Select(plant => plant.Id).ToArray();

        List<TaskListItemDto> tasks = await plantsRepository.GetPendingTasksAsync(ids, unitOfWork);
        List<RecurrenceListItemDto> recurrences = await plantsRepository.GetCareRecurrencesAsync(ids, unitOfWork);
        List<PlantPhotoDto> photos = await plantsRepository.GetPhotosAsync(ids, unitOfWork);
        List<PlantHealthCheck> healthChecks = await plantsRepository.GetHealthChecksAsync(ids, unitOfWork);
        List<PlantCheckIn> checkIns = await plantsRepository.GetCheckInsAsync(ids, unitOfWork);
        List<TaskListItemDto> careLog = await plantsRepository.GetCareLogAsync(ids, unitOfWork);
        List<Need> needs = await plantsRepository.GetNeedsAsync(ids, unitOfWork);

        var tasksByPlant = Group(tasks, task => PlantMapper.PlantIdOf(task.Data));
        var recurrencesByPlant = Group(recurrences, recurrence => PlantMapper.PlantIdOf(recurrence.Data));
        var photosByPlant = Group(photos, photo => photo.PlantId);
        var healthChecksByPlant = Group(healthChecks, check => check.PlantId);
        var checkInsByPlant = Group(checkIns, checkIn => checkIn.PlantId);
        var careLogByPlant = Group(careLog, task => PlantMapper.PlantIdOf(task.Data));
        var needsByPlant = Group(needs, need => need.PlantId);

        return plants
            .Select(plant => PlantMapper.ToDto(
                plant,
                tasksByPlant.GetValueOrDefault(plant.Id) ?? new List<TaskListItemDto>(),
                recurrencesByPlant.GetValueOrDefault(plant.Id) ?? new List<RecurrenceListItemDto>(),
                photosByPlant.GetValueOrDefault(plant.Id) ?? new List<PlantPhotoDto>(),
                healthChecksByPlant.GetValueOrDefault(plant.Id) ?? new List<PlantHealthCheck>(),
                checkInsByPlant.GetValueOrDefault(plant.Id) ?? new List<PlantCheckIn>(),
                careLogByPlant.GetValueOrDefault(plant.Id) ?? new List<TaskListItemDto>(),
                needsByPlant.GetValueOrDefault(plant.Id) ?? new List<Need>()))
            .ToList();
    }

    public static async Task<PlantSearchDto> LoadSearchAsync(Guid searchId, IPlantsRepository plantsRepository, IUnitOfWork unitOfWork)
    {
        PlantSearch search = await plantsRepository.GetSearchAsync(searchId, unitOfWork)
                             ?? throw new NotFoundException($"No plant search with id {searchId}", ExceptionCodes.PLANT_SEARCH_NOT_FOUND);

        return (await LoadAsync([search], plantsRepository, unitOfWork))[0];
    }

    /// <summary>Searches with the plants they came up with.</summary>
    public static async Task<List<PlantSearchDto>> LoadAsync(List<PlantSearch> searches, IPlantsRepository plantsRepository, IUnitOfWork unitOfWork)
    {
        List<Plant> plants = await plantsRepository.GetFoundAsync(searches.Select(search => search.Id).ToArray(), unitOfWork);
        Dictionary<Guid, PlantDto> dtos = (await LoadAsync(plants, plantsRepository, unitOfWork)).ToDictionary(plant => plant.Id);
        ILookup<Guid?, Plant> bySearch = plants.ToLookup(plant => plant.SearchId);

        return searches
            .Select(search => new PlantSearchDto
            {
                Id = search.Id,
                Query = search.Query,
                AskedAt = search.AskedAt,
                Model = search.Model,
                CreatedAt = search.CreatedAt,
                Plants = bySearch[search.Id].Select(plant => dtos[plant.Id]).ToList()
            })
            .ToList();
    }

    /// <summary>
    /// The rows come back filtered to these plants already, so a payload that
    /// no longer parses to an id can only be a race with a delete. Dropped
    /// rather than defended against.
    /// </summary>
    private static Dictionary<Guid, List<T>> Group<T>(List<T> rows, Func<T, Guid?> plantIdOf) =>
        rows.Select(row => (PlantId: plantIdOf(row), Row: row))
            .Where(pair => pair.PlantId.HasValue)
            .GroupBy(pair => pair.PlantId!.Value)
            .ToDictionary(group => group.Key, group => group.Select(pair => pair.Row).ToList());
}
