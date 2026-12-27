using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Operations.Projects;

public class DeleteProjectOperation : BaseOperation<DeleteProjectRequest, DeleteProjectResponse>
{
    private readonly IProjectsRepository _projectsRepository;

    public DeleteProjectOperation(
        ILogger<DeleteProjectOperation> logger,
        IValidator<DeleteProjectRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<DeleteProjectResponse> Execute(DeleteProjectRequest request, IUnitOfWork unitOfWork)
    {
        bool deleted = await _projectsRepository.DeleteAsync(request.Id, unitOfWork);

        if (!deleted)
        {
            throw new NotFoundException($"No project with id {request.Id}", ExceptionCodes.PROJECT_NOT_FOUND);
        }

        return new DeleteProjectResponse { Success = true };
    }
}
