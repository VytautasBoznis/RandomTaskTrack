using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Operations.Projects;

public class GetProjectsOperation : BaseOperation<GetProjectsRequest, GetProjectsResponse>
{
    private readonly IProjectsRepository _projectsRepository;

    public GetProjectsOperation(
        ILogger<GetProjectsOperation> logger,
        IValidator<GetProjectsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
    }

    protected override async Task<GetProjectsResponse> Execute(GetProjectsRequest request, IUnitOfWork unitOfWork)
    {
        return new GetProjectsResponse { Projects = await _projectsRepository.GetAllAsync(unitOfWork) };
    }
}
