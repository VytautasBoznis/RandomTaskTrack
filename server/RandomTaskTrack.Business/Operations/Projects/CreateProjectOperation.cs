using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Operations.Projects;

/// <summary>Only saves it. ProjectsController starts asking what it takes.</summary>
public class CreateProjectOperation : BaseOperation<CreateProjectRequest, CreateProjectResponse>
{
    private readonly IProjectsRepository _projectsRepository;

    public CreateProjectOperation(
        ILogger<CreateProjectOperation> logger,
        IValidator<CreateProjectRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CreateProjectResponse> Execute(CreateProjectRequest request, IUnitOfWork unitOfWork)
    {
        var project = new Project
        {
            Id = Guid.NewGuid(),
            Title = request.Title.Trim(),
            Details = request.Details?.Trim() ?? ""
        };

        await _projectsRepository.CreateAsync(project, unitOfWork);

        return new CreateProjectResponse
        {
            Project = (await _projectsRepository.GetByIdAsync(project.Id, unitOfWork))!
        };
    }
}
