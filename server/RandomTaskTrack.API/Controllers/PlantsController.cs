using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Ai;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Plants;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Base;
using RandomTaskTrack.Data.Response.Jobs;
using RandomTaskTrack.Data.Response.Plants;

namespace RandomTaskTrack.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class PlantsController : BaseController
{
    private readonly OperationFactory _operationFactory;
    private readonly AiJobRunner _jobs;

    public PlantsController(OperationFactory operationFactory, AiJobRunner jobs, ILogger<PlantsController> logger) : base(logger)
    {
        _operationFactory = operationFactory;
        _jobs = jobs;
    }

    /// <summary>Every plant, with its care schedule and its pending tasks.</summary>
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var request = new GetPlantsRequest { SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<GetPlantsOperation>().Run(request));
    }

    /// <summary>The plant a pot label is for: one, several to choose from, or none.</summary>
    [HttpGet("find")]
    public async Task<IActionResult> Find([FromQuery] FindPlantsRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<FindPlantsOperation>().Run(request));
    }

    /// <summary>Adds a plant and starts looking it up. Saved either way — see the response.</summary>
    [HttpPost]
    public async Task<IActionResult> Create(CreatePlantRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        CreatePlantResponse response = await _operationFactory.Get<CreatePlantOperation>().Run(request);

        var lookup = new ResearchPlantRequest { Id = response.Plant.Id, SessionUserData = request.SessionUserData };

        response.Job = (await _jobs.StartOrJoinAsync(
            AiJobKinds.PlantLookup,
            lookup.Id,
            operations => operations.Get<ResearchPlantOperation>().Run(lookup))).Response.Job;

        return Ok(response);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdatePlantRequest request)
    {
        request.Id = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<UpdatePlantOperation>().Run(request));
    }

    /// <summary>Asks again, optionally with a better description.</summary>
    [HttpPost("{id:guid}/research")]
    public async Task<IActionResult> Research(Guid id, ResearchPlantRequest request)
    {
        request.Id = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return await StartAsync(AiJobKinds.PlantLookup, id, operations => operations.Get<ResearchPlantOperation>().Run(request));
    }

    /// <summary>
    /// Adds a photo, and with it a stage. The AI is then asked what it shows,
    /// unless a stage is given.
    /// </summary>
    [HttpPost("{id:guid}/photos")]
    public async Task<IActionResult> AddPhoto(Guid id, AddPlantPhotoRequest request)
    {
        request.PlantId = id;
        request.SessionUserData = GetSessionModelFromJwt();

        AddPlantPhotoResponse response = await _operationFactory.Get<AddPlantPhotoOperation>().Run(request);

        if (request.Stage is null)
        {
            response.Job = (await StartReadingAsync(response.PhotoId)).Job;
        }

        return Ok(response);
    }

    /// <summary>Asks what a photo shows — for one whose first read failed.</summary>
    [HttpPost("photos/{photoId:guid}/reading")]
    public async Task<IActionResult> ReadPhoto(Guid photoId)
    {
        return Accepted(await StartReadingAsync(photoId));
    }

    /// <summary>
    /// The image itself. Not an envelope — this is what an img tag loads, once
    /// the UI has fetched it with the bearer token like every other call.
    /// </summary>
    [HttpGet("photos/{photoId:guid}")]
    public async Task<IActionResult> GetPhoto(Guid photoId)
    {
        var request = new GetPlantPhotoRequest { PhotoId = photoId, SessionUserData = GetSessionModelFromJwt() };

        GetPlantPhotoResponse response = await _operationFactory.Get<GetPlantPhotoOperation>().Run(request);

        return File(response.Image, response.MediaType);
    }

    [HttpDelete("photos/{photoId:guid}")]
    public async Task<IActionResult> DeletePhoto(Guid photoId)
    {
        var request = new DeletePlantPhotoRequest { PhotoId = photoId, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeletePlantPhotoOperation>().Run(request));
    }

    /// <summary>
    /// "What am I missing?", or asks it again. What the owner said about the needs
    /// stays, and is said through ProjectsController: a need is the same thing there.
    /// </summary>
    [HttpPost("{id:guid}/needs")]
    public async Task<IActionResult> AskNeeds(Guid id)
    {
        var request = new AskPlantNeedsRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return await StartAsync(AiJobKinds.PlantNeeds, id, operations => operations.Get<AskPlantNeedsOperation>().Run(request));
    }

    /// <summary>Dates a seed packet's plan from the day it actually gets sown.</summary>
    [HttpPost("{id:guid}/sowing")]
    public async Task<IActionResult> Sowing(Guid id, CreateSowingPlanRequest request)
    {
        request.PlantId = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<CreateSowingPlanOperation>().Run(request));
    }

    /// <summary>Puts the chosen care tasks on the board as recurrences.</summary>
    [HttpPost("{id:guid}/schedule")]
    public async Task<IActionResult> Schedule(Guid id, CreatePlantScheduleRequest request)
    {
        request.PlantId = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<CreatePlantScheduleOperation>().Run(request));
    }

    /// <summary>Confirms today's check-in. Refused while care is still due.</summary>
    [HttpPost("{id:guid}/checkin")]
    public async Task<IActionResult> CheckIn(Guid id, CheckInPlantRequest request)
    {
        request.PlantId = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<CheckInPlantOperation>().Run(request));
    }

    /// <summary>Adds an entry to the health log: a comment, photos, or both.</summary>
    [HttpPost("{id:guid}/health")]
    public async Task<IActionResult> AddHealthCheck(Guid id, AddPlantHealthCheckRequest request)
    {
        request.PlantId = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<AddPlantHealthCheckOperation>().Run(request));
    }

    /// <summary>Asks the AI what is wrong, going by that entry and what came before it.</summary>
    [HttpPost("health/{checkId:guid}/diagnosis")]
    public async Task<IActionResult> Diagnose(Guid checkId)
    {
        var request = new DiagnosePlantRequest { CheckId = checkId, SessionUserData = GetSessionModelFromJwt() };

        return await StartAsync(AiJobKinds.PlantDiagnosis, checkId, operations => operations.Get<DiagnosePlantOperation>().Run(request));
    }

    /// <summary>Puts the chosen treatment steps on the board, counted from today.</summary>
    [HttpPost("health/{checkId:guid}/plan")]
    public async Task<IActionResult> PlanTreatment(Guid checkId, CreateTreatmentPlanRequest request)
    {
        request.CheckId = checkId;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<CreateTreatmentPlanOperation>().Run(request));
    }

    /// <summary>Takes the entry and its photos. Tasks it put on the board stay.</summary>
    [HttpDelete("health/{checkId:guid}")]
    public async Task<IActionResult> DeleteHealthCheck(Guid checkId)
    {
        var request = new DeletePlantHealthCheckRequest { CheckId = checkId, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeletePlantHealthCheckOperation>().Run(request));
    }

    /// <summary>Takes the plant, its schedules and its pending tasks with it.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var request = new DeletePlantRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeletePlantOperation>().Run(request));
    }

    private async Task<AiJobResponse> StartReadingAsync(Guid photoId)
    {
        var request = new ReadPlantPhotoRequest { PhotoId = photoId, SessionUserData = GetSessionModelFromJwt() };

        return (await _jobs.StartOrJoinAsync(
            AiJobKinds.PlantPhoto,
            photoId,
            operations => operations.Get<ReadPlantPhotoOperation>().Run(request))).Response;
    }

    /// <summary>202: the answer takes longer than a request lives. See JobsController.</summary>
    private async Task<IActionResult> StartAsync<TResponse>(string kind, Guid targetId, Func<OperationFactory, Task<TResponse>> work)
        where TResponse : BaseResponse
    {
        return Accepted((await _jobs.StartOrJoinAsync(kind, targetId, work)).Response);
    }
}
