<!DOCTYPE html>
<html lang="en" class="dark">

<head>
    <meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ name }}</title>
    <link rel="stylesheet" href="/static/normalize.css">
    <link href="/static/logo.jpg" rel="icon" type="image/x-icon">
</head>

<body>
    <div id="root"></div>

    <input id="projKey" type="input" value="{{projKey}}" style="display: none;" />
    <input id="env" type="input" value="{{env}}" style="display: none;" />
    <input id="options" type="input" value="{{options}}" style="display: none;" />
</body>
<script type="text/javascript">
    try {
        window.projKey = document.getElementById('projKey').value;
        window.env = document.getElementById('env').value;
        const options = document.getElementById('options').value;
        window.options = JSON.parse(options);
    } catch (error) {
        console.error(error);
    }
</script>

</html>