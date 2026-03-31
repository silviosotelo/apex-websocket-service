create or replace package pkg_websocket is

     subtype t_room is varchar2(4000);
     subtype t_token is varchar2(4000);
     subtype t_event is varchar2(130);

     c_prefix    constant varchar2(20) := 'websocket:';
     c_separator constant varchar2(1) := ':';
     c_message   constant t_event := c_prefix || c_separator || 'message';
     c_refresh   constant t_event := c_prefix || c_separator || 'refresh';

     c_nodejs_url constant varchar2(200) := 'http://192.168.41.35:3000';

     function get_client_ip return varchar2;

     function get_tv_config(p_ip in varchar2) return clob;

     procedure emit_to_room
     (
          p_room  in t_room
         ,p_event in t_event
         ,p_data  in clob default null
     );

end pkg_websocket;
/
create or replace package body pkg_websocket is

     function get_client_ip return varchar2 is
          l_ip varchar2(100);
     begin
          -- Obtener IP del cliente desde APEX
          l_ip := COALESCE(OWA_UTIL.get_cgi_env('HTTP_X_FORWARDED_FOR'), OWA_UTIL.get_cgi_env('REMOTE_ADDR'));
     
          -- Si hay múltiples IPs separadas por coma, tomar la primera
          if INSTR(l_ip, ',') > 0
          then
               l_ip := SUBSTR(l_ip, 1, INSTR(l_ip, ',') - 1);
          end if;
     
          return trim(l_ip);
     exception
          when others then
               apex_debug.error('Error obteniendo IP: %s', sqlerrm);
               return null;
     end get_client_ip;

     function get_tv_config(p_ip in varchar2) return clob is
          l_json  clob;
          l_count number;
     begin
          -- Verificar si existe la TV
          select count(*)
          into   l_count
          from   tv_config
          where  tv_ip = p_ip
          and    activo = 'S';
     
          if l_count = 0
          then
               -- TV no encontrada
               apex_json.initialize_clob_output;
               apex_json.open_object;
               apex_json.write('success', false);
               apex_json.write('message', 'TV no registrada para IP: ' || p_ip);
               apex_json.close_object;
               l_json := apex_json.get_clob_output;
               apex_json.free_output;
               return l_json;
          end if;
     
          -- Construir JSON con datos de la TV
          apex_json.initialize_clob_output;
          apex_json.open_object;
          apex_json.write('success', true);
     
          for rec in (select tv_id
                            ,tv_nombre
                            ,tv_ip
                            ,sala
                      from   tv_config
                      where  tv_ip = p_ip
                      and    activo = 'S')
          loop
               apex_json.write('tvId', rec.tv_id);
               apex_json.write('tvNombre', rec.tv_nombre);
               apex_json.write('tvIp', rec.tv_ip);
               apex_json.write('sala', rec.sala);
          end loop;
     
          apex_json.close_object;
          l_json := apex_json.get_clob_output;
          apex_json.free_output;
     
          return l_json;
     exception
          when others then
               apex_debug.error('Error en get_tv_config: %s', sqlerrm);
               raise;
     end get_tv_config;

     procedure http_post
     (
          p_endpoint in varchar2
         ,p_json     in clob
     ) is
          l_response clob;
     begin
          apex_web_service.g_request_headers.DELETE;
          apex_web_service.g_request_headers(1).name := 'Content-Type';
          apex_web_service.g_request_headers(1).value := 'application/json';
     
          l_response := apex_web_service.make_rest_request(p_url => c_nodejs_url || p_endpoint, p_http_method => 'POST', p_body => p_json);
     
          if apex_web_service.g_status_code not in (200, 201)
          then
               apex_debug.error('HTTP error %s: %s', apex_web_service.g_status_code, l_response);
          end if;
     exception
          when others then
               apex_debug.error('Error HTTP POST: %s', sqlerrm);
               -- No hacer RAISE para que no falle el trigger principal
     end http_post;

     procedure emit_to_room
     (
          p_room  in t_room
         ,p_event in t_event
         ,p_data  in clob default null
     ) is
          l_json clob;
     begin
          apex_json.initialize_clob_output;
          apex_json.open_object;
          apex_json.write('action', 'emitToRoom');
          apex_json.write('room', p_room);
          apex_json.write('event', p_event);
     
          if p_data is not null
          then
               apex_json.parse(p_data); -- Validar JSON
               apex_json.write_raw('data', p_data);
          end if;
     
          apex_json.close_object;
          l_json := apex_json.get_clob_output;
          apex_json.free_output;
     
          http_post('/api/emit', l_json);
     
          pkg_util_log.log_llamada(NVL($$plsql_unit, 'WEBSOCKET_PKG'), 'emit_to_room => room=' || p_room || ',event=' || p_event, 'EMIT', p_room);
     exception
          when others then
               apex_debug.error('Error en %s: %s', $$plsql_unit, sqlerrm);
               pkg_util_log.log_error($$plsql_unit, sqlcode, utl_call_stack.error_msg(utl_call_stack.error_depth));
               -- No hacer RAISE
     end emit_to_room;

end pkg_websocket;
/
