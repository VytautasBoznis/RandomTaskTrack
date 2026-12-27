using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Ai;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Plants;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Jobs;
using RandomTaskTrack.Data.Response.Plants;

namespace RandomTaskTrack.API.Controllers;

/// <summary>
/// The plant finder. What it finds are plants, so wanting one goes through
/// PlantsController like any other change to a plant.
/// </summary>
[Route("api/plant-searches")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class PlantSearchesController : BaseController
{
    private readonly OperationFactory _operationFactory;
    private readonly AiJobRunner _jobs;

    public PlantSearchesController(OperationFactory operationFactory, AiJobRunner jobs, ILogger<PlantSearchesController> logger) : base(logger)
    {
        _operationFactory = operationFactory;
        _jobs = jobs;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var request = new GetPlantSearchesRequest { SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<GetPlantSearchesOperation>().Run(request));
    }

    /// <summary>Saves a search, and starts looking.</summary>
    [HttpPost]
    public async Task<IActionResult> Create(CreatePlantSearchRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        CreatePlantSearchResponse response = await _operationFactory.Get<CreatePlantSearchOperation>().Run(request);

        await StartAnsweringAsync(response.Search.Id);

        return Ok(response);
    }

    /// <summary>Tries again, for a search that failed. One with an answer keeps it.</summary>
    [HttpPost("{id:guid}/answer")]
    public async Task<IActionResult> Answer(Guid id)
    {
        return Accepted(await StartAnsweringAsync(id));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var request = new DeletePlantSearchRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeletePlantSearchOperation>().Run(request));
    }

    /// <summary>
    /// Looks closer at one of the plants. The same kind of job as a lookup, which it
    /// is for the most part, so the two never run side by side for one plant.
    /// </summary>
    [HttpPost("plants/{plantId:guid}/check")]
    public async Task<IActionResult> Check(Guid plantId)
    {
        var request = new CheckPlantCandidateRequest { Id = plantId, SessionUserData = GetSessionModelFromJwt() };

        return Accepted((await _jobs.StartOrJoinAsync(
            AiJobKinds.PlantLookup,
            plantId,
            operations => operations.Get<CheckPlantCandidateOperation>().Run(request))).Response);
    }

    private async Task<AiJobResponse> StartAnsweringAsync(Guid id)
    {
        var request = new AnswerPlantSearchRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return (await _jobs.StartOrJoinAsync(
            AiJobKinds.PlantSearch,
            id,
            operations => operations.Get<AnswerPlantSearchOperation>().Run(request))).Response;
    }
}
