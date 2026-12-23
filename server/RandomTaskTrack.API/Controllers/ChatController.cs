using System.Net;
using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Ai;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Chat;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Request.Chat;
using RandomTaskTrack.Data.Response.Jobs;

namespace RandomTaskTrack.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class ChatController : BaseController
{
    private readonly OperationFactory _operationFactory;
    private readonly AiJobRunner _jobs;

    public ChatController(OperationFactory operationFactory, AiJobRunner jobs, ILogger<ChatController> logger) : base(logger)
    {
        _operationFactory = operationFactory;
        _jobs = jobs;
    }

    [HttpGet("conversations")]
    public async Task<IActionResult> GetConversations([FromQuery] GetConversationsRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<GetConversationsOperation>().Run(request));
    }

    [HttpGet("conversations/{id:guid}")]
    public async Task<IActionResult> GetConversation(Guid id)
    {
        var request = new GetConversationRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<GetConversationOperation>().Run(request));
    }

    /// <summary>One agent turn, as a job. See JobsController.</summary>
    [HttpPost("messages")]
    public async Task<IActionResult> SendMessage(SendChatMessageRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        // A new conversation has no id to be busy under yet, and nothing to
        // collide with either.
        (AiJobResponse response, bool started) = await _jobs.StartOrJoinAsync(
            AiJobKinds.Chat,
            request.ConversationId ?? Guid.NewGuid(),
            operations => operations.Get<SendChatMessageOperation>().Run(request));

        // Everywhere else, asking twice is the same question. Here it is a
        // second message, and joining the first one's turn would swallow it.
        if (!started)
        {
            throw new BaseAppException(
                "Still answering your previous message.",
                statusCode: HttpStatusCode.Conflict,
                errorCode: ExceptionCodes.AI_JOB_RUNNING);
        }

        return Accepted(response);
    }

    [HttpDelete("conversations/{id:guid}")]
    public async Task<IActionResult> DeleteConversation(Guid id)
    {
        var request = new DeleteConversationRequest { Id = id, SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<DeleteConversationOperation>().Run(request));
    }
}
