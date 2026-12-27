using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Ai;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Gear;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Data.Response.Jobs;

namespace RandomTaskTrack.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class GearController : BaseController
{
    private readonly OperationFactory _operationFactory;
    private readonly AiJobRunner _jobs;

    public GearController(OperationFactory operationFactory, AiJobRunner jobs, ILogger<GearController> logger) : base(logger)
    {
        _operationFactory = operationFactory;
        _jobs = jobs;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var request = new GetGearRequest { SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<GetGearOperation>().Run(request));
    }

    /// <summary>Adds one item or a list of them. Photos are read right away.</summary>
    [HttpPost]
    public async Task<IActionResult> Create(CreateGearRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        CreateGearResponse response = await _operationFactory.Get<CreateGearOperation>().Run(request);

        if (request.Photos.Count > 0)
        {
            await StartReadingAsync(response.Items[0].Id);
        }

        return Ok(response);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateGearItemRequest request)
    {
        request.Id = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<UpdateGearItemOperation>().Run(request));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var request = new DeleteGearItemRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeleteGearItemOperation>().Run(request));
    }

    /// <summary>Adds photos, and has the AI look at them.</summary>
    [HttpPost("{id:guid}/photos")]
    public async Task<IActionResult> AddPhotos(Guid id, AddGearPhotosRequest request)
    {
        request.ItemId = id;
        request.SessionUserData = GetSessionModelFromJwt();

        AddGearPhotosResponse response = await _operationFactory.Get<AddGearPhotosOperation>().Run(request);

        response.Job = (await StartReadingAsync(id)).Job;

        return Ok(response);
    }

    /// <summary>Looks at the photos again, for when the first time failed.</summary>
    [HttpPost("{id:guid}/reading")]
    public async Task<IActionResult> Read(Guid id)
    {
        return Accepted(await StartReadingAsync(id));
    }

    /// <summary>The image itself. See PlantsController.GetPhoto.</summary>
    [HttpGet("photos/{photoId:guid}")]
    public async Task<IActionResult> GetPhoto(Guid photoId)
    {
        var request = new GetGearPhotoRequest { PhotoId = photoId, SessionUserData = GetSessionModelFromJwt() };

        GetGearPhotoResponse response = await _operationFactory.Get<GetGearPhotoOperation>().Run(request);

        return File(response.Image, response.MediaType);
    }

    [HttpDelete("photos/{photoId:guid}")]
    public async Task<IActionResult> DeletePhoto(Guid photoId)
    {
        var request = new DeleteGearPhotoRequest { PhotoId = photoId, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeleteGearPhotoOperation>().Run(request));
    }

    private async Task<AiJobResponse> StartReadingAsync(Guid id)
    {
        var request = new ReadGearRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return (await _jobs.StartOrJoinAsync(
            AiJobKinds.GearReading,
            id,
            operations => operations.Get<ReadGearOperation>().Run(request))).Response;
    }
}
