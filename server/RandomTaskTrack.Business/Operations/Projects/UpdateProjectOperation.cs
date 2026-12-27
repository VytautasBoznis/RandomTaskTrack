using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Operations.Projects;

public class UpdateProjectOperation : BaseOperation<UpdateProjectRequest, UpdateProjectResponse>
{
    private readonly IProjectsRepository _projectsRepository;

    public UpdateProjectOperation(
        ILogger<UpdateProjectOperation> logger,
        IValidator<UpdateProjectRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<UpdateProjectResponse> Execute(UpdateProjectRequest request, IUnitOfWork unitOfWork)
    {
        Project project = await _projectsRepository.GetByIdAsync(request.Id, unitOfWork)
                          ?? throw new NotFoundException($"No project with id {request.Id}", ExceptionCodes.PROJECT_NOT_FOUND);

        project.Title = request.Title.Trim();
        project.Details = request.Details?.Trim() ?? "";

        await _projectsRepository.UpdateAsync(project, unitOfWork);

        return new UpdateProjectResponse { Project = project };
    }
}
