using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Ai;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Projects;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Jobs;
using RandomTaskTrack.Data.Response.Projects;

namespace RandomTaskTrack.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class ProjectsController : BaseController
{
    private readonly OperationFactory _operationFactory;
    private readonly AiJobRunner _jobs;

    public ProjectsController(OperationFactory operationFactory, AiJobRunner jobs, ILogger<ProjectsController> logger) : base(logger)
    {
        _operationFactory = operationFactory;
        _jobs = jobs;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var request = new GetProjectsRequest { SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<GetProjectsOperation>().Run(request));
    }

    /// <summary>Adds a project, and starts working out what it takes.</summary>
    [HttpPost]
    public async Task<IActionResult> Create(CreateProjectRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        CreateProjectResponse response = await _operationFactory.Get<CreateProjectOperation>().Run(request);

        await StartAskingAsync(response.Project.Id);

        return Ok(response);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateProjectRequest request)
    {
        request.Id = id;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<UpdateProjectOperation>().Run(request));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var request = new DeleteProjectRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeleteProjectOperation>().Run(request));
    }

    /// <summary>Asks again. What the owner said about the needs stays.</summary>
    [HttpPost("{id:guid}/needs")]
    public async Task<IActionResult> Ask(Guid id)
    {
        return Accepted(await StartAskingAsync(id));
    }

    [HttpPut("needs/{needId:guid}")]
    public async Task<IActionResult> Correct(Guid needId, CorrectNeedRequest request)
    {
        request.Id = needId;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<CorrectNeedOperation>().Run(request));
    }

    /// <summary>"Got it": adds the item to the gear, which then covers the need.</summary>
    [HttpPost("needs/{needId:guid}/gear")]
    public async Task<IActionResult> Fulfil(Guid needId, FulfilNeedRequest request)
    {
        request.Id = needId;
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<FulfilNeedOperation>().Run(request));
    }

    private async Task<AiJobResponse> StartAskingAsync(Guid id)
    {
        var request = new AskProjectNeedsRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return (await _jobs.StartOrJoinAsync(
            AiJobKinds.ProjectNeeds,
            id,
            operations => operations.Get<AskProjectNeedsOperation>().Run(request))).Response;
    }
}
