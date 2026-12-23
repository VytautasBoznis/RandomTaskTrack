using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Ai;
using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Response.Jobs;

namespace RandomTaskTrack.API.Controllers;

/// <summary>Where the page asks whether the AI has answered yet.</summary>
[Route("api/[controller]")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class JobsController : BaseController
{
    private readonly AiJobRunner _jobs;

    public JobsController(AiJobRunner jobs, ILogger<JobsController> logger) : base(logger)
    {
        _jobs = jobs;
    }

    /// <summary>Everything still running, for a page that was closed on one.</summary>
    [HttpGet]
    public async Task<IActionResult> GetRunning()
    {
        return Ok(new AiJobsResponse { Jobs = await _jobs.GetAllRunningAsync() });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id)
    {
        AiJobDto job = await _jobs.GetAsync(id)
                       ?? throw new NotFoundException($"No job with id {id}", ExceptionCodes.AI_JOB_NOT_FOUND);

        return Ok(new AiJobResponse { Job = job });
    }
}
