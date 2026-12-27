using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Projects;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Projects;
using RandomTaskTrack.Interfaces.Repositories.Gear;
using RandomTaskTrack.Interfaces.Repositories.Projects;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Operations.Projects;

/// <summary>
/// Asks what a project takes, or asks again. The answer replaces the list, except
/// for what the owner said about it. See NeedsList.
/// </summary>
public class AskProjectNeedsOperation : BaseOperation<AskProjectNeedsRequest, AskProjectNeedsResponse>
{
    private readonly IProjectsRepository _projectsRepository;
    private readonly IGearRepository _gearRepository;
    private readonly ISettingsRepository _settingsRepository;
    private readonly INeedsFinder _finder;

    public AskProjectNeedsOperation(
        ILogger<AskProjectNeedsOperation> logger,
        IValidator<AskProjectNeedsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository,
        IGearRepository gearRepository,
        ISettingsRepository settingsRepository,
        INeedsFinder finder) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
        _gearRepository = gearRepository;
        _settingsRepository = settingsRepository;
        _finder = finder;
    }

    /// <summary>Only the saving is one, and that starts once the AI has answered.</summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<AskProjectNeedsResponse> Execute(AskProjectNeedsRequest request, IUnitOfWork unitOfWork)
    {
        NeedsAnswer answer = await _finder.FindForProjectAsync(
            await GetAsync(request.Id, unitOfWork),
            await _gearRepository.GetAllAsync(unitOfWork),
            (await _settingsRepository.GetAsync(unitOfWork)).HomeConditions,
            CancellationToken.None);

        await unitOfWork.BeginTransactionAsync();

        // Read again: that took a while, and both may have been edited meanwhile.
        Project project = await GetAsync(request.Id, unitOfWork);
        List<GearItem> gear = await _gearRepository.GetAllAsync(unitOfWork);

        project.Summary = answer.Summary;
        project.AskedAt = DateTime.UtcNow;
        project.AskModel = answer.Model;
        project.Needs = NeedsList.Merge(project.Needs, answer.Needs, gear.Select(item => item.Id).ToHashSet());
        project.Needs.ForEach(need => need.ProjectId = project.Id);

        await _projectsRepository.SaveAnswerAsync(project, unitOfWork);
        await unitOfWork.CommitAsync();

        return new AskProjectNeedsResponse { Project = project };
    }

    private async Task<Project> GetAsync(Guid id, IUnitOfWork unitOfWork) =>
        await _projectsRepository.GetByIdAsync(id, unitOfWork)
        ?? throw new NotFoundException($"No project with id {id}", ExceptionCodes.PROJECT_NOT_FOUND);
}
