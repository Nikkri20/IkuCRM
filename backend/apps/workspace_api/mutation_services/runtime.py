from contextvars import ContextVar


_CURRENT_WORKSPACE_USER = ContextVar("current_workspace_user", default=None)


def bind_workspace_mutation_user(user):
    return _CURRENT_WORKSPACE_USER.set(user)


def reset_workspace_mutation_user(token):
    _CURRENT_WORKSPACE_USER.reset(token)


def get_current_workspace_user():
    return _CURRENT_WORKSPACE_USER.get()

