namespace RandomTaskTrack.Data.Models.Constants;

public static class ExceptionCodes
{
    public const string AUTH_EMAIL_AND_PASSWORD_MISSMATCH = "AUTH_EMAIL_AND_PASSWORD_MISSMATCH";
    public const string AUTH_EMAIL_ALREADY_EXISTS = "AUTH_EMAIL_ALREADY_EXISTS";
    public const string AUTH_CURRENT_PASSWORD_INVALID = "AUTH_CURRENT_PASSWORD_INVALID";
    public const string USER_UNAUTHORIZED = "USER_UNAUTHORIZED";

    public const string TASK_NOT_FOUND = "TASK_NOT_FOUND";
    public const string TASK_ALREADY_COMPLETED = "TASK_ALREADY_COMPLETED";
    public const string RECURRENCE_NOT_FOUND = "RECURRENCE_NOT_FOUND";
    public const string RECURRENCE_INVALID_RULE = "RECURRENCE_INVALID_RULE";
    public const string DOMAIN_NOT_FOUND = "DOMAIN_NOT_FOUND";
    public const string CONVERSATION_NOT_FOUND = "CONVERSATION_NOT_FOUND";
    public const string NOTE_NOT_FOUND = "NOTE_NOT_FOUND";
    public const string GEAR_NOT_FOUND = "GEAR_NOT_FOUND";
    public const string GEAR_READING_FAILED = "GEAR_READING_FAILED";

    public const string PROJECT_NOT_FOUND = "PROJECT_NOT_FOUND";
    public const string NEEDS_FAILED = "NEEDS_FAILED";
    public const string NEED_NOT_FOUND = "NEED_NOT_FOUND";

    public const string RECIPE_NOT_FOUND = "RECIPE_NOT_FOUND";
    public const string RECIPE_PICK_NOT_FOUND = "RECIPE_PICK_NOT_FOUND";
    public const string RECIPE_FAMILY_NOT_FOUND = "RECIPE_FAMILY_NOT_FOUND";
    public const string RECIPE_NO_FAMILIES = "RECIPE_NO_FAMILIES";
    public const string RECIPE_NO_NEW_DISHES = "RECIPE_NO_NEW_DISHES";
    public const string RECIPE_SOURCE_NOT_CONFIGURED = "RECIPE_SOURCE_NOT_CONFIGURED";
    public const string RECIPE_SOURCE_FAILED = "RECIPE_SOURCE_FAILED";

    public const string PLANT_NOT_FOUND = "PLANT_NOT_FOUND";
    public const string PLANT_SEARCH_NOT_FOUND = "PLANT_SEARCH_NOT_FOUND";
    public const string PLANT_RESEARCH_FAILED = "PLANT_RESEARCH_FAILED";
    public const string PLANT_HEALTH_CHECK_NOT_FOUND = "PLANT_HEALTH_CHECK_NOT_FOUND";
    public const string PLANT_CHECKINS_OFF = "PLANT_CHECKINS_OFF";
    public const string PLANT_CHECKIN_TASKS_DUE = "PLANT_CHECKIN_TASKS_DUE";

    public const string FINANCE_ACCOUNT_NOT_FOUND = "FINANCE_ACCOUNT_NOT_FOUND";
    public const string FINANCE_ACCOUNT_NAME_EXISTS = "FINANCE_ACCOUNT_NAME_EXISTS";
    public const string FINANCE_ACCOUNT_IN_USE = "FINANCE_ACCOUNT_IN_USE";
    public const string FINANCE_FLOW_NOT_FOUND = "FINANCE_FLOW_NOT_FOUND";
    public const string FINANCE_ENTRY_NOT_FOUND = "FINANCE_ENTRY_NOT_FOUND";
    public const string FINANCE_HOLDING_NOT_FOUND = "FINANCE_HOLDING_NOT_FOUND";
    public const string FINANCE_TRADE_NOT_FOUND = "FINANCE_TRADE_NOT_FOUND";
    public const string FINANCE_DIVIDEND_NOT_FOUND = "FINANCE_DIVIDEND_NOT_FOUND";
    public const string FINANCE_DEPOSIT_NOT_FOUND = "FINANCE_DEPOSIT_NOT_FOUND";
    public const string FINANCE_DEBT_NOT_FOUND = "FINANCE_DEBT_NOT_FOUND";
    public const string FINANCE_DEBT_PAYMENT_NOT_FOUND = "FINANCE_DEBT_PAYMENT_NOT_FOUND";

    /// <summary>Terms that cannot amortise — a payment below the interest, dates the wrong way round.</summary>
    public const string FINANCE_DEBT_IMPOSSIBLE = "FINANCE_DEBT_IMPOSSIBLE";
    public const string FINANCE_TARGET_NOT_FOUND = "FINANCE_TARGET_NOT_FOUND";
    public const string FINANCE_CURRENCY_NOT_FOUND = "FINANCE_CURRENCY_NOT_FOUND";
    public const string FINANCE_SYMBOL_EXISTS = "FINANCE_SYMBOL_EXISTS";
    public const string FINANCE_PRICE_SOURCE_FAILED = "FINANCE_PRICE_SOURCE_FAILED";

    public const string LEARNING_GOAL_NOT_FOUND = "LEARNING_GOAL_NOT_FOUND";
    public const string LEARNING_STEP_NOT_FOUND = "LEARNING_STEP_NOT_FOUND";
    public const string LEARNING_CREDENTIAL_NOT_FOUND = "LEARNING_CREDENTIAL_NOT_FOUND";
    public const string LEARNING_CREDENTIAL_PERMANENT = "LEARNING_CREDENTIAL_PERMANENT";
    public const string LEARNING_CREDENTIAL_NOT_DATED = "LEARNING_CREDENTIAL_NOT_DATED";
    public const string LEARNING_RESEARCH_FAILED = "LEARNING_RESEARCH_FAILED";

    public const string AI_PROVIDER_NOT_CONFIGURED = "AI_PROVIDER_NOT_CONFIGURED";
    public const string AI_PROVIDER_FAILED = "AI_PROVIDER_FAILED";
    public const string AI_PROVIDER_TIMEOUT = "AI_PROVIDER_TIMEOUT";
    public const string AI_TOOL_LIMIT_EXCEEDED = "AI_TOOL_LIMIT_EXCEEDED";
    public const string AI_JOB_NOT_FOUND = "AI_JOB_NOT_FOUND";
    public const string AI_JOB_LOST = "AI_JOB_LOST";
    public const string AI_JOB_RUNNING = "AI_JOB_RUNNING";

    public const string VALIDATION_FAILED = "VALIDATION_FAILED";
}
