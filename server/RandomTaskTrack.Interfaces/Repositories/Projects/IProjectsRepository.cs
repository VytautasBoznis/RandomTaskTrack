using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Base;

namespace RandomTaskTrack.Interfaces.Repositories.Projects;

public interface IProjectsRepository
{
    /// <summary>Newest first, each with its needs.</summary>
    Task<List<Project>> GetAllAsync(IUnitOfWork unitOfWork);

    /// <summary>With its needs.</summary>
    Task<Project?> GetByIdAsync(Guid id, IUnitOfWork unitOfWork);

    Task CreateAsync(Project project, IUnitOfWork unitOfWork);

    /// <summary>What the owner typed, and nothing else.</summary>
    Task UpdateAsync(Project project, IUnitOfWork unitOfWork);

    /// <summary>What the AI answered: the summary, and exactly these needs.</summary>
    Task SaveAnswerAsync(Project project, IUnitOfWork unitOfWork);

    Task<bool> DeleteAsync(Guid id, IUnitOfWork unitOfWork);

    Task<Need?> GetNeedAsync(Guid id, IUnitOfWork unitOfWork);

    /// <summary>What the owner said about a need, and nothing else.</summary>
    Task CorrectNeedAsync(Need need, IUnitOfWork unitOfWork);
}
