using Microsoft.AspNetCore.Mvc;
using RandomTaskTrack.API.ActionFilters;
using RandomTaskTrack.API.Controllers.Base;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Settings;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Settings;

namespace RandomTaskTrack.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[TypeFilter(typeof(AuthorizationFilter), Arguments = new object[] { UserRole.User })]
public class SettingsController : BaseController
{
    private readonly OperationFactory _operationFactory;

    public SettingsController(OperationFactory operationFactory, ILogger<SettingsController> logger) : base(logger)
    {
        _operationFactory = operationFactory;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var request = new GetSettingsRequest { SessionUserData = GetSessionModelFromJwt() };

        return Ok(await _operationFactory.Get<GetSettingsOperation>().Run(request));
    }

    [HttpPut]
    public async Task<IActionResult> Update(UpdateSettingsRequest request)
    {
        request.SessionUserData = GetSessionModelFromJwt();

        return Ok(await _operationFactory.Get<UpdateSettingsOperation>().Run(request));
    }
}
